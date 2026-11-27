package com.enroute.common.web;

/** Generic {@code { "message": "..." }} response used by simple endpoints. */
public record MessageResponse(String message) {

    public static MessageResponse of(String message) {
        return new MessageResponse(message);
    }
}
