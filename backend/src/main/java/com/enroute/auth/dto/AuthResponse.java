package com.enroute.auth.dto;

import com.enroute.user.UserDto;

/** Login / registration response: {@code { token, refreshToken, tokenType, user }}. */
public record AuthResponse(String token, String refreshToken, String tokenType, UserDto user) {

    public static AuthResponse bearer(String token, String refreshToken, UserDto user) {
        return new AuthResponse(token, refreshToken, "Bearer", user);
    }
}
