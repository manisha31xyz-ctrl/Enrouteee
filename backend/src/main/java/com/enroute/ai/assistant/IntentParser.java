package com.enroute.ai.assistant;

import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Deterministic, dependency-free intent and entity extraction.
 *
 * <p>This runs on every message so the assistant has grounded slots (origin, destination,
 * date, …) before any tool is called or the LLM is consulted. It also makes the assistant
 * fully functional when no LLM provider is configured.
 */
@Component
public class IntentParser {

    /** The parsed intent plus the entities extracted from a user message. */
    public record ParsedMessage(
            AssistantIntent intent,
            String origin,
            String destination,
            LocalDate date,
            String timeOfDay,
            Integer seats,
            UUID rideId,
            UUID bookingId,
            UUID driverId) {
    }

    private static final Pattern UUID_PATTERN = Pattern.compile(
            "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}");

    private static final Pattern FROM_TO = Pattern.compile(
            "(?i)\\bfrom\\s+(.+?)\\s+\\bto\\s+(.+?)(?=\\s+\\b(?:on|at|for|in|by|tomorrow|today|tonight|this|next|morning|afternoon|evening|night)\\b|[.?!,;]|$)");

    private static final Pattern TO_FROM = Pattern.compile(
            "(?i)\\bto\\s+(.+?)\\s+\\bfrom\\s+(.+?)(?=\\s+\\b(?:on|at|for|in|by|tomorrow|today|tonight|this|next|morning|afternoon|evening|night)\\b|[.?!,;]|$)");

    private static final Pattern TO_ONLY = Pattern.compile(
            "(?i)\\b(?:travel|go|drive|head|ride|get)\\s+to\\s+(.+?)(?=\\s+\\b(?:on|at|for|in|by|tomorrow|today|tonight|this|next|morning|afternoon|evening|night)\\b|[.?!,;]|$)");

    private static final Pattern SEATS = Pattern.compile(
            "(?i)\\b(\\d{1,2})\\s*(?:seat|seats|passenger|passengers|people|person|pax)\\b");

    private static final Pattern SEATS_FOR = Pattern.compile("(?i)\\bfor\\s+(\\d{1,2})\\b");

    private static final Pattern ISO_DATE = Pattern.compile("\\b(\\d{4}-\\d{2}-\\d{2})\\b");

    public ParsedMessage parse(String raw) {
        String text = raw == null ? "" : raw.trim();
        String lower = text.toLowerCase(Locale.ROOT);

        List<UUID> uuids = new ArrayList<>();
        Matcher uuidMatcher = UUID_PATTERN.matcher(text);
        while (uuidMatcher.find()) {
            uuids.add(UUID.fromString(uuidMatcher.group()));
        }
        UUID bookingId = null;
        UUID driverId = null;
        UUID rideId = null;
        if (lower.contains("booking") && !uuids.isEmpty()) {
            bookingId = uuids.remove(0);
        }
        if (lower.contains("driver") && !uuids.isEmpty()) {
            driverId = uuids.remove(0);
        }
        if (lower.contains("ride") && !uuids.isEmpty()) {
            rideId = uuids.remove(0);
        }
        if (rideId == null && !uuids.isEmpty()) {
            rideId = uuids.remove(0);
        }

        String origin = null;
        String destination = null;
        Matcher fromTo = FROM_TO.matcher(text);
        Matcher toFrom = TO_FROM.matcher(text);
        if (fromTo.find()) {
            origin = cleanLocation(fromTo.group(1));
            destination = cleanLocation(fromTo.group(2));
        } else if (toFrom.find()) {
            destination = cleanLocation(toFrom.group(1));
            origin = cleanLocation(toFrom.group(2));
        } else {
            Matcher toOnly = TO_ONLY.matcher(text);
            if (toOnly.find()) {
                destination = cleanLocation(toOnly.group(1));
            }
        }

        Integer seats = null;
        Matcher seatsMatcher = SEATS.matcher(text);
        if (seatsMatcher.find()) {
            seats = Integer.parseInt(seatsMatcher.group(1));
        } else {
            Matcher seatsFor = SEATS_FOR.matcher(text);
            if (seatsFor.find()) {
                seats = Integer.parseInt(seatsFor.group(1));
            }
        }

        LocalDate date = null;
        String timeOfDay = null;
        if (lower.contains("day after tomorrow")) {
            date = LocalDate.now().plusDays(2);
        } else if (lower.contains("tomorrow")) {
            date = LocalDate.now().plusDays(1);
        } else if (lower.contains("today") || lower.contains("tonight")) {
            date = LocalDate.now();
        } else {
            Matcher iso = ISO_DATE.matcher(text);
            if (iso.find()) {
                date = LocalDate.parse(iso.group(1));
            }
        }
        if (lower.contains("morning")) {
            timeOfDay = "morning";
        } else if (lower.contains("afternoon")) {
            timeOfDay = "afternoon";
        } else if (lower.contains("evening")) {
            timeOfDay = "evening";
        } else if (lower.contains("night") || lower.contains("tonight")) {
            timeOfDay = "night";
        }

        AssistantIntent intent = detectIntent(lower, bookingId, rideId, driverId);
        return new ParsedMessage(intent, origin, destination, date, timeOfDay, seats, rideId, bookingId, driverId);
    }

    private AssistantIntent detectIntent(String lower, UUID bookingId, UUID rideId, UUID driverId) {
        if (lower.contains("cancel") && (lower.contains("policy") || lower.contains("polic")
                || lower.contains("refund") || lower.contains("compensation"))) {
            return AssistantIntent.CANCELLATION_POLICY;
        }
        if (lower.contains("cancellation") || lower.contains("cancellation policy")) {
            return AssistantIntent.CANCELLATION_POLICY;
        }
        if ((lower.contains("booking") && (lower.contains("status") || lower.contains("my booking")))
                || (bookingId != null && lower.contains("status"))) {
            return AssistantIntent.BOOKING_STATUS;
        }
        if (lower.contains("reliab") || lower.contains("trustworth") || lower.contains("safe driver")
                || driverId != null) {
            return AssistantIntent.DRIVER_RELIABILITY;
        }
        if (lower.contains("compare")) {
            return AssistantIntent.COMPARE_ROUTES;
        }
        if (lower.contains("safety") || lower.contains("sos") || lower.contains("emergency")
                || lower.contains("women")) {
            return AssistantIntent.SAFETY_INFO;
        }
        if (lower.contains("price") || lower.contains("cost") || lower.contains("fare")
                || lower.contains("how much") || lower.contains("pricing")) {
            return AssistantIntent.PRICE_ESTIMATE;
        }
        if (lower.contains("detail") || (rideId != null && lower.contains("about"))) {
            return AssistantIntent.RIDE_DETAILS;
        }
        if (lower.contains("search") || lower.contains("find") || lower.contains("available")
                || lower.contains("ride") || lower.contains("travel") || lower.contains("trip")
                || lower.contains("from") || lower.contains("drive")) {
            return AssistantIntent.SEARCH_RIDES;
        }
        return AssistantIntent.HELP;
    }

    private String cleanLocation(String value) {
        String cleaned = value.trim()
                .replaceAll("[.?!,;]+$", "")
                .replaceAll("(?i)\\b(tomorrow|today|tonight|this|next|morning|afternoon|evening|night)\\b", "")
                .trim();
        return cleaned.isEmpty() ? null : cleaned;
    }
}
