package edu.oswego.csc480.rest;

import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.security.Principal;
import java.time.Clock;

/**
 * Makes retried creates safe. A POST that carries an {@code Idempotency-Key} header is run once per
 * user, path and key: a repeat after success gets the first answer again, and a repeat while the first
 * is still running gets 409. A failed request is forgotten, so it can be retried. Requests without the
 * header behave as before. The client must use a new key whenever the request body changes.
 */
@Provider
@Priority(Priorities.USER + 100) // after OwnershipFilter
public class IdempotencyFilter implements ContainerRequestFilter, ContainerResponseFilter {
    public static final String HEADER = "Idempotency-Key";
    static final int MAX_KEY_LENGTH = 128;

    private static final String CLAIMED = IdempotencyFilter.class.getName() + ".claimed";
    private static final IdempotencyStore SHARED = new IdempotencyStore(Clock.systemUTC(), 10_000);

    private final Logger log = LoggerFactory.getLogger(IdempotencyFilter.class);
    private final IdempotencyStore store;

    public IdempotencyFilter() {
        this(SHARED);
    }

    IdempotencyFilter(IdempotencyStore store) {
        this.store = store;
    }

    @Override
    public void filter(ContainerRequestContext request) {
        if (!"POST".equals(request.getMethod())) return;

        String key = request.getHeaderString(HEADER);
        if (key == null || key.isBlank() || key.length() > MAX_KEY_LENGTH) return;

        Principal user = request.getSecurityContext().getUserPrincipal();
        if (user == null) return;

        String scoped = user.getName() + '\n' + request.getUriInfo().getPath() + '\n' + key;
        IdempotencyStore.Entry earlier = store.claim(scoped);
        if (earlier == null) {
            request.setProperty(CLAIMED, scoped);
            return;
        }

        IdempotencyStore.Saved saved = earlier.saved();
        if (saved == null) {
            log.info("Repeated create request while the first is still running.");
            request.abortWith(Response.status(Response.Status.CONFLICT).build());
            return;
        }

        log.info("Repeated create request; returning the first answer without creating again.");
        Response.ResponseBuilder replay = Response.status(saved.status());
        if (saved.entity() != null) replay.entity(saved.entity()).type(saved.mediaType());
        if (saved.location() != null) replay.location(saved.location());
        request.abortWith(replay.build());
    }

    @Override
    public void filter(ContainerRequestContext request, ContainerResponseContext response) {
        if (!(request.getProperty(CLAIMED) instanceof String scoped)) return;

        if (response.getStatus() >= 200 && response.getStatus() < 300) {
            String mediaType = response.getMediaType() == null ? "application/json" : response.getMediaType().toString();
            store.complete(scoped, new IdempotencyStore.Saved(
                    response.getStatus(), response.getEntity(), mediaType, response.getLocation()));
        } else {
            store.release(scoped);
        }
    }
}
