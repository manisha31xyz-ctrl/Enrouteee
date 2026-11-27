package com.enroute.integration.llm;

import java.util.List;
import java.util.Optional;

/**
 * Abstraction over an LLM chat provider. Implementations must be fail-safe: on any
 * error {@link #complete(List)} returns {@link Optional#empty()} so the caller can fall
 * back to a deterministic response instead of surfacing a provider error or, worse,
 * inventing an answer.
 */
public interface LlmProvider {

    String providerName();

    boolean available();

    /** Returns the assistant's reply text, or empty when the provider is unavailable or errored. */
    Optional<String> complete(List<ChatTurn> messages);
}
