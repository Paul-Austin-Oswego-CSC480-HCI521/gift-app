package edu.oswego.csc480.rest;

import java.net.URI;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Remembers recent create requests by key, so a repeat can be answered without creating anything.
 *
 * This lives in memory on purpose: it needs no database change. The limits are that a restart or
 * redeploy forgets every key, and that several server instances would each keep their own.
 */
class IdempotencyStore {
    /** Long enough for a slow save; short enough that a request which died silently can be retried. */
    static final Duration IN_PROGRESS_FOR = Duration.ofMinutes(1);
    static final Duration REMEMBERED_FOR = Duration.ofMinutes(10);

    /** What to send again for a repeated request. */
    record Saved(int status, Object entity, String mediaType, URI location) {}

    /** {@code saved} is null while the first request is still running. */
    record Entry(Saved saved, Instant expires) {}

    private final ConcurrentHashMap<String, Entry> entries = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int capacity;

    IdempotencyStore(Clock clock, int capacity) {
        this.clock = clock;
        this.capacity = capacity;
    }

    /**
     * Claims a key. Returns null if the caller now owns it and should carry on, or the existing entry
     * if the same request is running or has already succeeded. When the store is full the request is
     * let through unprotected rather than refused.
     */
    Entry claim(String key) {
        Instant now = clock.instant();
        if (entries.size() >= capacity) {
            entries.values().removeIf(entry -> !entry.expires().isAfter(now));
            if (entries.size() >= capacity && !entries.containsKey(key)) return null;
        }
        Entry[] existing = new Entry[1];
        entries.compute(key, (ignored, entry) -> {
            if (entry != null && entry.expires().isAfter(now)) {
                existing[0] = entry;
                return entry;
            }
            return new Entry(null, now.plus(IN_PROGRESS_FOR));
        });
        return existing[0];
    }

    void complete(String key, Saved saved) {
        entries.computeIfPresent(key, (ignored, entry) -> new Entry(saved, clock.instant().plus(REMEMBERED_FOR)));
    }

    /** Forgets a key whose request failed, so it can be tried again. */
    void release(String key) {
        entries.remove(key);
    }
}
