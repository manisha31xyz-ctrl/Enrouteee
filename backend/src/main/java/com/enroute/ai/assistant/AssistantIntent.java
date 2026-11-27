package com.enroute.ai.assistant;

/** Recognised assistant intents. The parser maps free text onto exactly one of these. */
public enum AssistantIntent {
    SEARCH_RIDES,
    RIDE_DETAILS,
    COMPARE_ROUTES,
    DRIVER_RELIABILITY,
    PRICE_ESTIMATE,
    BOOKING_STATUS,
    CANCELLATION_POLICY,
    SAFETY_INFO,
    HELP
}
