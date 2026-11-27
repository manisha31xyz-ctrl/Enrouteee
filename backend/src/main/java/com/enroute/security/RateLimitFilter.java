package com.enroute.security;

import com.enroute.config.AppProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Lightweight in-memory fixed-window rate limiter for authentication and AI endpoints.
 * Complements (does not replace) infrastructure-level throttling.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private final ConcurrentHashMap<String, Deque<Long>> hits = new ConcurrentHashMap<>();
    private final AppProperties properties;
    private final ObjectMapper objectMapper;

    public RateLimitFilter(AppProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain) throws ServletException, IOException {
        Integer limit = limitFor(request.getServletPath());
        if (limit != null && isExceeded(clientKey(request, request.getServletPath()), limit)) {
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("status", 429);
            payload.put("message", "Too many requests. Please slow down and try again shortly.");
            payload.put("errors", Map.of());
            response.getWriter().write(objectMapper.writeValueAsString(payload));
            return;
        }
        filterChain.doFilter(request, response);
    }

    private Integer limitFor(String path) {
        if (path.startsWith("/api/auth/")) {
            return properties.getSecurity().getAuthRateLimitPerMinute();
        }
        if (path.startsWith("/api/ai/")) {
            return properties.getSecurity().getAiRateLimitPerMinute();
        }
        if (path.startsWith("/api/users/me/avatar") || path.startsWith("/api/drivers/documents")) {
            return properties.getSecurity().getUploadRateLimitPerMinute();
        }
        return null;
    }

    private String clientKey(HttpServletRequest request, String path) {
        String forwarded = request.getHeader("X-Forwarded-For");
        String ip = (forwarded != null && !forwarded.isBlank())
                ? forwarded.split(",")[0].trim()
                : request.getRemoteAddr();
        return ip + "|" + path;
    }

    private boolean isExceeded(String key, int limit) {
        if (limit <= 0) {
            return false;
        }
        long now = System.currentTimeMillis();
        long windowStart = now - 60_000L;
        Deque<Long> deque = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && deque.peekFirst() < windowStart) {
                deque.pollFirst();
            }
            if (deque.size() >= limit) {
                return true;
            }
            deque.addLast(now);
            return false;
        }
    }
}
