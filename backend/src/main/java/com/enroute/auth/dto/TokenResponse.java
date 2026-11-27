package com.enroute.auth.dto;

/** Refresh-rotation response: {@code { token, refreshToken, tokenType, expiresIn }}. */
public record TokenResponse(String token, String refreshToken, String tokenType, long expiresIn) {

    public static TokenResponse bearer(String token, String refreshToken, long expiresInSeconds) {
        return new TokenResponse(token, refreshToken, "Bearer", expiresInSeconds);
    }
}
