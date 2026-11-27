package com.enroute.ride.dto;

import com.enroute.common.domain.Enums.LuggageSize;

/** Amenities / rules attached to a ride. */
public record RidePreferencesDto(
        boolean instantBook,
        boolean smokingAllowed,
        boolean petsAllowed,
        LuggageSize luggageSize,
        boolean womenOnly) {
}
