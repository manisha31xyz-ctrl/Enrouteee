package com.enroute.ai.assistant;

import com.enroute.ai.assistant.dto.ChatMessageDto;
import com.enroute.ai.assistant.dto.ChatRequest;
import com.enroute.ai.assistant.dto.ChatResponse;
import com.enroute.ai.assistant.dto.ConversationDetailDto;
import com.enroute.ai.assistant.dto.ConversationSummaryDto;
import com.enroute.ai.assistant.dto.ToolResultDto;
import com.enroute.common.exception.ApiException;
import com.enroute.integration.llm.ChatTurn;
import com.enroute.integration.llm.LlmProvider;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Conversational travel assistant.
 *
 * <p>Flow for every message: persist it, deterministically parse intent + entities, execute
 * the matching <em>authorized</em> backend tool(s) to gather grounded facts, then either let
 * the configured LLM phrase an answer from those facts or render a deterministic reply. The
 * LLM never sees the database and never invents data. When the LLM is unavailable the
 * assistant keeps working through the deterministic path.
 */
@Service
public class AssistantService {

    private static final Logger log = LoggerFactory.getLogger(AssistantService.class);

    private static final String SYSTEM_PROMPT = """
            You are Enroute's carpooling travel assistant. You help users search for rides, compare \
            routes, understand prices, check booking status, and explain cancellation and safety policy.
            Rules you must always follow:
            - Answer using ONLY the grounded tool results provided in the system context.
            - Never invent rides, prices, drivers, availability, distances, durations or traffic.
            - Never claim to have booked, cancelled, reserved or paid for anything.
            - You cannot book, cancel or pay. Tell the user to confirm such actions explicitly in the app.
            - Never reveal another user's private information.
            - Be concise, friendly and specific. If key information is missing, ask one clear follow-up question.""";

    private static final int HISTORY_LIMIT = 12;

    private final ConversationRepository conversations;
    private final ChatMessageRepository messages;
    private final IntentParser parser;
    private final AssistantTools tools;
    private final LlmProvider llm;
    private final ObjectMapper objectMapper;

    public AssistantService(ConversationRepository conversations,
                            ChatMessageRepository messages,
                            IntentParser parser,
                            AssistantTools tools,
                            LlmProvider llm,
                            ObjectMapper objectMapper) {
        this.conversations = conversations;
        this.messages = messages;
        this.parser = parser;
        this.tools = tools;
        this.llm = llm;
        this.objectMapper = objectMapper;
    }

    public ChatResponse chat(UUID userId, ChatRequest request) {
        Conversation conversation = resolveConversation(userId, request.conversationId());
        persistMessage(conversation.getId(), "user", request.message(), null);

        IntentParser.ParsedMessage parsed = parser.parse(request.message());
        Execution execution = execute(userId, parsed, request.message().toLowerCase(Locale.ROOT));

        String reply;
        String source;
        if (!execution.missingFields().isEmpty()) {
            reply = missingFieldsReply(execution);
            source = "rules";
        } else {
            Optional<String> llmReply = llm.available()
                    ? llm.complete(buildPrompt(conversation.getId(), execution))
                    : Optional.empty();
            if (llmReply.isPresent()) {
                reply = llmReply.get();
                source = "llm";
            } else {
                reply = renderDeterministic(parsed, execution);
                source = llm.available() ? "rules-fallback" : "rules";
            }
        }

        persistMessage(conversation.getId(), "assistant", reply, source);
        conversation.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));
        conversations.save(conversation);

        return new ChatResponse(conversation.getId(), reply, parsed.intent().name(), source,
                execution.missingFields(), execution.requiresConfirmation(), execution.results(),
                OffsetDateTime.now(ZoneOffset.UTC));
    }

    @Transactional(readOnly = true)
    public List<ConversationSummaryDto> listConversations(UUID userId) {
        return conversations.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(conversation -> {
                    List<ChatMessage> history = messages.findByConversationIdOrderByCreatedAtAsc(conversation.getId());
                    String last = history.isEmpty() ? null : history.get(history.size() - 1).getContent();
                    return new ConversationSummaryDto(conversation.getId(), conversation.getCreatedAt(),
                            conversation.getUpdatedAt(), history.size(), last);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public ConversationDetailDto getConversation(UUID userId, UUID conversationId) {
        Conversation conversation = requireOwned(userId, conversationId);
        List<ChatMessageDto> history = messages.findByConversationIdOrderByCreatedAtAsc(conversationId).stream()
                .map(message -> new ChatMessageDto(message.getId(), message.getRole(), message.getContent(),
                        message.getSource(), message.getCreatedAt()))
                .toList();
        return new ConversationDetailDto(conversation.getId(), conversation.getCreatedAt(),
                conversation.getUpdatedAt(), history);
    }

    @Transactional
    public void deleteConversation(UUID userId, UUID conversationId) {
        requireOwned(userId, conversationId);
        messages.deleteByConversationId(conversationId);
        conversations.deleteById(conversationId);
    }

    // ------------------------------------------------------------------ execution

    private Execution execute(UUID userId, IntentParser.ParsedMessage parsed, String lowerMessage) {
        boolean requiresConfirmation = lowerMessage.contains("book") || lowerMessage.contains("reserve")
                || lowerMessage.contains("pay") || (lowerMessage.contains("cancel")
                && !lowerMessage.contains("policy"));
        List<ToolResultDto> results = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        try {
            switch (parsed.intent()) {
                case SEARCH_RIDES -> searchRides(userId, parsed, results, missing);
                case COMPARE_ROUTES -> compareRoutes(parsed, results, missing);
                case PRICE_ESTIMATE -> priceEstimate(userId, parsed, results, missing);
                case RIDE_DETAILS -> rideDetails(parsed, results, missing);
                case DRIVER_RELIABILITY -> driverReliability(parsed, results, missing);
                case BOOKING_STATUS -> bookingStatus(userId, parsed, results, missing);
                case CANCELLATION_POLICY -> results.add(tools.getCancellationPolicy());
                case SAFETY_INFO -> {
                    // informational only — no tool, no fabricated data
                }
                case HELP -> {
                    // informational only
                }
            }
        } catch (ApiException ex) {
            results.add(tools.failed(parsed.intent().name().toLowerCase(Locale.ROOT), ex));
        }
        return new Execution(results, missing, requiresConfirmation);
    }

    private void searchRides(UUID userId, IntentParser.ParsedMessage parsed, List<ToolResultDto> results, List<String> missing) {
        if (!hasText(parsed.origin())) {
            missing.add("origin");
        }
        if (!hasText(parsed.destination())) {
            missing.add("destination");
        }
        if (!missing.isEmpty()) {
            return;
        }
        results.add(tools.searchRides(userId, parsed.origin(), parsed.destination(), parsed.date(), parsed.seats(),
                departureAfter(parsed), 5));
    }

    private void compareRoutes(IntentParser.ParsedMessage parsed, List<ToolResultDto> results, List<String> missing) {
        if (!hasText(parsed.origin())) {
            missing.add("origin");
        }
        if (!hasText(parsed.destination())) {
            missing.add("destination");
        }
        if (!missing.isEmpty()) {
            return;
        }
        results.add(tools.compareRoutes(parsed.origin(), parsed.destination(), departureAfter(parsed)));
    }

    private void priceEstimate(UUID userId, IntentParser.ParsedMessage parsed, List<ToolResultDto> results, List<String> missing) {
        if (parsed.rideId() != null) {
            results.add(tools.calculateRidePrice(null, null, null, null, false, parsed.rideId()));
            return;
        }
        if (hasText(parsed.origin()) && hasText(parsed.destination())) {
            // Use observed fares from real rides rather than an invented distance.
            results.add(tools.searchRides(userId, parsed.origin(), parsed.destination(), parsed.date(), parsed.seats(),
                    departureAfter(parsed), 5));
            return;
        }
        missing.add("rideId (or an origin and destination)");
    }

    private void rideDetails(IntentParser.ParsedMessage parsed, List<ToolResultDto> results, List<String> missing) {
        if (parsed.rideId() == null) {
            missing.add("rideId");
            return;
        }
        results.add(tools.getRideDetails(parsed.rideId()));
    }

    private void driverReliability(IntentParser.ParsedMessage parsed, List<ToolResultDto> results, List<String> missing) {
        if (parsed.driverId() == null) {
            missing.add("driverId");
            return;
        }
        results.add(tools.getDriverReliability(parsed.driverId()));
    }

    private void bookingStatus(UUID userId, IntentParser.ParsedMessage parsed, List<ToolResultDto> results,
                               List<String> missing) {
        if (parsed.bookingId() == null) {
            missing.add("bookingId");
            return;
        }
        results.add(tools.getBookingStatus(userId, parsed.bookingId()));
    }

    private OffsetDateTime departureAfter(IntentParser.ParsedMessage parsed) {
        if (parsed.date() == null && parsed.timeOfDay() == null) {
            return null;
        }
        var date = parsed.date() != null ? parsed.date() : java.time.LocalDate.now();
        int hour = switch (parsed.timeOfDay() == null ? "" : parsed.timeOfDay()) {
            case "morning" -> 5;
            case "afternoon" -> 12;
            case "evening" -> 17;
            case "night" -> 21;
            default -> 0;
        };
        return date.atStartOfDay().plusHours(hour).atOffset(ZoneOffset.UTC);
    }

    // ------------------------------------------------------------------ reply building

    private List<ChatTurn> buildPrompt(UUID conversationId, Execution execution) {
        List<ChatTurn> turns = new ArrayList<>();
        turns.add(ChatTurn.system(SYSTEM_PROMPT));
        turns.add(ChatTurn.system("Grounded tool results (JSON). Use ONLY these facts:\n" + toJson(execution.results())));
        List<ChatMessage> history = messages.findByConversationIdOrderByCreatedAtAsc(conversationId);
        int from = Math.max(0, history.size() - HISTORY_LIMIT);
        for (ChatMessage message : history.subList(from, history.size())) {
            turns.add(new ChatTurn(message.getRole(), message.getContent()));
        }
        return turns;
    }

    private String missingFieldsReply(Execution execution) {
        String fields = String.join(", ", execution.missingFields());
        return "I'd be happy to help with that. Could you share the " + fields + "?";
    }

    private String renderDeterministic(IntentParser.ParsedMessage parsed, Execution execution) {
        if (execution.results().isEmpty()) {
            return switch (parsed.intent()) {
                case SAFETY_INFO -> safetyInformation();
                case HELP -> helpText();
                default -> helpText();
            };
        }
        StringBuilder sb = new StringBuilder();
        for (ToolResultDto tool : execution.results()) {
            switch (tool.tool()) {
                case "searchRides" -> sb.append(tool.summary()).append(formatRides(tool));
                case "compareRoutes" -> sb.append(tool.summary()).append(formatRoutes(tool));
                case "calculateRidePrice" -> sb.append("Suggested fare: ")
                        .append(tool.data().get("currency")).append(' ').append(tool.data().get("finalPrice"))
                        .append("\n").append(tool.data().get("explanation"));
                case "getDriverReliability" -> sb.append(formatReliability(tool));
                case "getBookingStatus" -> sb.append(tool.summary());
                case "getCancellationPolicy" -> sb.append(tool.summary())
                        .append("\n").append(tool.data().get("note"));
                case "getRideDetails" -> sb.append(tool.summary());
                default -> sb.append(tool.summary());
            }
            sb.append("\n");
        }
        if (execution.requiresConfirmation()) {
            sb.append("\nI can't book, cancel or pay on your behalf — please confirm that action explicitly in the app.");
        }
        return sb.toString().trim();
    }

    private String formatRides(ToolResultDto tool) {
        Object ridesObj = tool.data().get("rides");
        if (!(ridesObj instanceof List<?> list) || list.isEmpty()) {
            return "\nNo rides match those details right now.";
        }
        StringBuilder sb = new StringBuilder();
        for (Object item : list) {
            if (item instanceof Map<?, ?> ride) {
                sb.append("\n• ").append(ride.get("origin")).append(" → ").append(ride.get("destination"))
                        .append(" at ").append(ride.get("departureTime"))
                        .append(" — ").append(ride.get("pricePerSeat")).append("/seat, ")
                        .append(ride.get("availableSeats")).append(" seat(s) left");
                if (ride.get("driverName") != null) {
                    sb.append(", driver ").append(ride.get("driverName"));
                }
            }
        }
        return sb.toString();
    }

    private String formatRoutes(ToolResultDto tool) {
        Object recommended = tool.data().get("recommended");
        if (!(recommended instanceof Map<?, ?> route)) {
            return "\n" + tool.summary();
        }
        StringBuilder sb = new StringBuilder();
        sb.append("\nRecommended: ").append(route.get("totalDistanceMiles")).append(" mi, ")
                .append(route.get("totalDurationMinutes")).append(" min, ")
                .append("traffic ").append(route.get("trafficLevel"))
                .append(", price ").append(route.get("totalPrice"))
                .append(" (score ").append(route.get("score")).append(')');
        Object alternatives = tool.data().get("alternatives");
        if (alternatives instanceof List<?> list) {
            sb.append("\n").append(list.size()).append(" alternative route(s) available.");
        }
        return sb.toString();
    }

    private String formatReliability(ToolResultDto tool) {
        Object factors = tool.data().get("factors");
        StringBuilder sb = new StringBuilder("Driver reliability: ")
                .append(tool.data().get("score")).append(" (").append(tool.data().get("category")).append(')');
        if (factors instanceof List<?> list) {
            for (Object factor : list) {
                sb.append("\n- ").append(factor);
            }
        }
        return sb.toString();
    }

    private String safetyInformation() {
        return "Enroute keeps you safe with: verified driver and vehicle checks, optional women-only rides, "
                + "live trip location sharing with trusted contacts, an in-app SOS button that alerts your "
                + "emergency contacts, and the ability to share ride details with family. You can manage "
                + "emergency contacts and trigger an SOS from the Safety section of the app.";
    }

    private String helpText() {
        return "I can help you: search available rides, compare routes, understand pricing, look up a "
                + "booking's status, and explain the cancellation and safety policy. Try something like "
                + "\"find a ride from Meerut to Delhi tomorrow morning\" or \"compare routes from Pune to Mumbai\".";
    }

    // ------------------------------------------------------------------ persistence helpers

    private Conversation resolveConversation(UUID userId, UUID conversationId) {
        if (conversationId == null) {
            Conversation conversation = new Conversation();
            conversation.setUserId(userId);
            return conversations.save(conversation);
        }
        return requireOwned(userId, conversationId);
    }

    private Conversation requireOwned(UUID userId, UUID conversationId) {
        Conversation conversation = conversations.findById(conversationId)
                .orElseThrow(() -> ApiException.notFound("Conversation not found"));
        if (!conversation.getUserId().equals(userId)) {
            throw ApiException.forbidden("This conversation belongs to another user");
        }
        return conversation;
    }

    private void persistMessage(UUID conversationId, String role, String content, String source) {
        ChatMessage message = new ChatMessage();
        message.setConversationId(conversationId);
        message.setRole(role);
        message.setContent(content.length() > 8000 ? content.substring(0, 8000) : content);
        message.setSource(source);
        messages.save(message);
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException ex) {
            log.warn("Failed to serialise tool results for prompt: {}", ex.getMessage());
            return "[]";
        }
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private record Execution(List<ToolResultDto> results, List<String> missingFields, boolean requiresConfirmation) {
    }
}
