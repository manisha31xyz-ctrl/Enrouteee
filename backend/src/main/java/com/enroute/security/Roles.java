package com.enroute.security;

import com.enroute.common.domain.Enums.UserRole;

import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Maps the user's primary role to the set of effective granted roles.
 * A {@code BOTH} user is granted passenger + driver + both capabilities.
 */
public final class Roles {

    private Roles() {
    }

    public static Set<UserRole> effective(UserRole role) {
        Set<UserRole> roles = new LinkedHashSet<>();
        if (role == null) {
            return roles;
        }
        switch (role) {
            case BOTH -> {
                roles.add(UserRole.PASSENGER);
                roles.add(UserRole.DRIVER);
                roles.add(UserRole.BOTH);
            }
            default -> roles.add(role);
        }
        return roles;
    }
}
