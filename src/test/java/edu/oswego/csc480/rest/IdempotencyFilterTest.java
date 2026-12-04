package edu.oswego.csc480.rest;

import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.core.UriInfo;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.net.URI;
import java.security.Principal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class IdempotencyFilterTest {
    private final MutableClock clock = new MutableClock();
    private final IdempotencyFilter filter = new IdempotencyFilter(new IdempotencyStore(clock, 100));

    @Test
    void repeatAfterSuccessGetsTheFirstAnswerAgain() {
        ContainerRequestContext first = request("POST", "ada", "user/1/person", "k1");
        filter.filter(first);
        verify(first, never()).abortWith(any());
        filter.filter(first, response(201, "created", URI.create("api/user/1/gift/7")));

        Response replay = abortedWith(request("POST", "ada", "user/1/person", "k1"));
        assertEquals(201, replay.getStatus());
        assertEquals("created", replay.getEntity());
        assertEquals(URI.create("api/user/1/gift/7"), replay.getLocation());
    }

    @Test
    void repeatWhileTheFirstIsRunningGets409() {
        filter.filter(request("POST", "ada", "user/1/person", "k1"));
        assertEquals(409, abortedWith(request("POST", "ada", "user/1/person", "k1")).getStatus());
    }

    @Test
    void failedRequestCanBeRetried() {
        ContainerRequestContext first = request("POST", "ada", "user/1/person", "k1");
        filter.filter(first);
        filter.filter(first, response(500, null, null));
        assertRuns(request("POST", "ada", "user/1/person", "k1"));
    }

    @Test
    void keysAreSeparatePerUserPathAndKey() {
        filter.filter(request("POST", "ada", "user/1/person", "k1"));
        assertRuns(request("POST", "grace", "user/1/person", "k1"));
        assertRuns(request("POST", "ada", "user/1/wished_items", "k1"));
        assertRuns(request("POST", "ada", "user/1/person", "k2"));
    }

    @Test
    void requestsWithoutAKeyAUserOrAPostAreNotTracked() {
        for (int i = 0; i < 2; i++) {
            assertRuns(request("POST", "ada", "user/1/person", null));
            assertRuns(request("POST", "ada", "user/1/person", " "));
            assertRuns(request("POST", "ada", "user/1/person", "x".repeat(IdempotencyFilter.MAX_KEY_LENGTH + 1)));
            assertRuns(request("POST", null, "auth/signup", "k1"));
            assertRuns(request("PUT", "ada", "user/1/person/2", "k1"));
        }
    }

    @Test
    void keysExpire() {
        ContainerRequestContext first = request("POST", "ada", "user/1/person", "k1");
        filter.filter(first);
        filter.filter(first, response(201, null, null));

        clock.advance(IdempotencyStore.REMEMBERED_FOR.plusSeconds(1));
        assertRuns(request("POST", "ada", "user/1/person", "k1"));

        // A request that never answered does not block its key for long.
        clock.advance(IdempotencyStore.IN_PROGRESS_FOR.plusSeconds(1));
        assertRuns(request("POST", "ada", "user/1/person", "k1"));
    }

    @Test
    void aFullStoreLetsNewRequestsThrough() {
        IdempotencyFilter small = new IdempotencyFilter(new IdempotencyStore(clock, 1));
        small.filter(request("POST", "ada", "user/1/person", "k1"));
        for (int i = 0; i < 2; i++) {
            ContainerRequestContext other = request("POST", "ada", "user/1/person", "k2");
            small.filter(other);
            verify(other, never()).abortWith(any());
        }
    }

    private void assertRuns(ContainerRequestContext request) {
        filter.filter(request);
        verify(request, never()).abortWith(any());
    }

    private Response abortedWith(ContainerRequestContext request) {
        filter.filter(request);
        ArgumentCaptor<Response> sent = ArgumentCaptor.forClass(Response.class);
        verify(request).abortWith(sent.capture());
        return sent.getValue();
    }

    private static ContainerRequestContext request(String method, String user, String path, String key) {
        ContainerRequestContext request = mock(ContainerRequestContext.class);
        when(request.getMethod()).thenReturn(method);
        when(request.getHeaderString(IdempotencyFilter.HEADER)).thenReturn(key);
        SecurityContext security = mock(SecurityContext.class);
        if (user != null) {
            Principal principal = () -> user;
            when(security.getUserPrincipal()).thenReturn(principal);
        }
        when(request.getSecurityContext()).thenReturn(security);
        UriInfo uri = mock(UriInfo.class);
        when(uri.getPath()).thenReturn(path);
        when(request.getUriInfo()).thenReturn(uri);
        Map<String, Object> properties = new HashMap<>();
        doAnswer(call -> properties.put(call.getArgument(0), call.getArgument(1)))
                .when(request).setProperty(anyString(), any());
        when(request.getProperty(anyString())).thenAnswer(call -> properties.get(call.<String>getArgument(0)));
        return request;
    }

    private static ContainerResponseContext response(int status, Object entity, URI location) {
        ContainerResponseContext response = mock(ContainerResponseContext.class);
        when(response.getStatus()).thenReturn(status);
        when(response.getEntity()).thenReturn(entity);
        when(response.getMediaType()).thenReturn(MediaType.APPLICATION_JSON_TYPE);
        when(response.getLocation()).thenReturn(location);
        return response;
    }

    private static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T00:00:00Z");

        void advance(Duration by) {
            now = now.plus(by);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }
}
