package com.enroute.integration.llm;

import com.enroute.config.AppProperties;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;
import java.util.Optional;

/**
 * OpenAI-compatible chat completion adapter. Activated with {@code enroute.ai.provider=openai}
 * and works with any provider exposing the {@code /chat/completions} contract.
 *
 * <p>All calls are fail-safe: a missing API key, timeout or non-2xx response yields
 * {@link Optional#empty()} and the caller uses its deterministic fallback.
 */
@Component
@ConditionalOnProperty(name = "enroute.ai.provider", havingValue = "openai")
public class OpenAiCompatibleLlmProvider implements LlmProvider {

    private static final Logger log = LoggerFactory.getLogger(OpenAiCompatibleLlmProvider.class);

    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final RestClient client;

    public OpenAiCompatibleLlmProvider(AppProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        Duration timeout = properties.getAi().getTimeout();
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(timeout);
        factory.setReadTimeout(timeout);
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(properties.getAi().getBaseUrl())
                .requestFactory(factory);
        if (StringUtils.hasText(properties.getAi().getApiKey())) {
            builder.defaultHeader("Authorization", "Bearer " + properties.getAi().getApiKey());
        }
        this.client = builder.build();
    }

    @Override
    public String providerName() {
        return "openai-compatible";
    }

    @Override
    public boolean available() {
        return StringUtils.hasText(properties.getAi().getApiKey())
                && StringUtils.hasText(properties.getAi().getBaseUrl());
    }

    @Override
    public Optional<String> complete(List<ChatTurn> messages) {
        if (!available()) {
            return Optional.empty();
        }
        try {
            ObjectNode payload = objectMapper.createObjectNode();
            payload.put("model", properties.getAi().getModel());
            payload.put("temperature", 0.2);
            ArrayNode array = payload.putArray("messages");
            for (ChatTurn turn : messages) {
                ObjectNode message = array.addObject();
                message.put("role", turn.role());
                message.put("content", turn.content());
            }
            JsonNode body = client.post()
                    .uri("/chat/completions")
                    .body(payload)
                    .retrieve()
                    .body(JsonNode.class);
            if (body == null || !body.has("choices") || body.get("choices").isEmpty()) {
                return Optional.empty();
            }
            JsonNode content = body.get("choices").get(0).path("message").path("content");
            return content.isTextual() && !content.asText().isBlank()
                    ? Optional.of(content.asText().trim())
                    : Optional.empty();
        } catch (RuntimeException ex) {
            log.warn("LLM completion failed: {}", ex.getMessage());
            return Optional.empty();
        }
    }
}
