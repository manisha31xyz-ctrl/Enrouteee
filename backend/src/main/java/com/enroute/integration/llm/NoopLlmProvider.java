package com.enroute.integration.llm;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

/**
 * Default LLM provider used when none is configured. It reports unavailable and returns
 * empty so the assistant falls back to its deterministic, grounded response path.
 */
@Component
@ConditionalOnProperty(name = "enroute.ai.provider", havingValue = "none", matchIfMissing = true)
public class NoopLlmProvider implements LlmProvider {

    @Override
    public String providerName() {
        return "none";
    }

    @Override
    public boolean available() {
        return false;
    }

    @Override
    public Optional<String> complete(List<ChatTurn> messages) {
        return Optional.empty();
    }
}
