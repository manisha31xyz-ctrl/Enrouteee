package com.enroute.user;

import com.enroute.common.domain.Enums.UserRole;
import com.enroute.common.persistence.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "users")
@Getter
@Setter
public class User extends BaseEntity {

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(length = 32)
    private String phone;

    @Column(length = 300)
    private String bio;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(length = 20)
    private String gender;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role;

    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified = false;

    @Column(name = "phone_verified", nullable = false)
    private boolean phoneVerified = false;

    @Column(name = "id_verified", nullable = false)
    private boolean idVerified = false;

    @Column(nullable = false)
    private boolean active = true;

    @Column(precision = 3, scale = 2)
    private BigDecimal rating;

    @Column(name = "total_rides", nullable = false)
    private int totalRides = 0;

    /** Granted roles, kept in sync with {@link #role} (mirrors the {@code user_roles} table). */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_roles", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "role", nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    private Set<UserRole> roles = new LinkedHashSet<>();

    /**
     * Whether this user has declared themselves as female. Used to enforce women-only
     * ride visibility and booking eligibility.
     */
    public boolean isFemale() {
        if (gender == null) {
            return false;
        }
        String normalized = gender.trim().toLowerCase();
        return normalized.equals("female") || normalized.equals("f") || normalized.equals("woman");
    }
}
