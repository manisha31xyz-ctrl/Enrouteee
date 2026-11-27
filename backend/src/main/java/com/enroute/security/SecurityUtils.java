package com.enroute.security;

import com.enroute.common.exception.ApiException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.UUID;

/**
 * Convenience accessors for the currently authenticated principal.
 */
public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static UserPrincipal principalOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UserPrincipal principal) {
            return principal;
        }
        return null;
    }

    public static UserPrincipal requirePrincipal() {
        UserPrincipal principal = principalOrNull();
        if (principal == null) {
            throw ApiException.unauthorized("Authentication required");
        }
        return principal;
    }

    public static UUID requireUserId() {
        return requirePrincipal().getId();
    }

    public static UUID userIdOrNull() {
        UserPrincipal principal = principalOrNull();
        return principal == null ? null : principal.getId();
    }

    public static boolean isAdmin() {
        UserPrincipal principal = principalOrNull();
        return principal != null && principal.isAdmin();
    }
}
