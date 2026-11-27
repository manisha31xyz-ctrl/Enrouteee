package com.enroute.ai.assistant;

import com.enroute.ai.assistant.dto.ChatRequest;
import com.enroute.ai.assistant.dto.ChatResponse;
import com.enroute.ai.assistant.dto.ConversationDetailDto;
import com.enroute.ai.assistant.dto.ConversationSummaryDto;
import com.enroute.common.web.MessageResponse;
import com.enroute.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/ai/assistant")
@Tag(name = "AI Assistant", description = "Conversational travel assistant with authorized backend tools")
public class AssistantController {

    private final AssistantService assistantService;

    public AssistantController(AssistantService assistantService) {
        this.assistantService = assistantService;
    }

    @PostMapping("/chat")
    @Operation(summary = "Send a message to the travel assistant")
    public ChatResponse chat(@Valid @RequestBody ChatRequest request) {
        return assistantService.chat(SecurityUtils.requireUserId(), request);
    }

    @GetMapping("/conversations")
    @Operation(summary = "List the authenticated user's conversations")
    public List<ConversationSummaryDto> conversations() {
        return assistantService.listConversations(SecurityUtils.requireUserId());
    }

    @GetMapping("/conversations/{id}")
    @Operation(summary = "Read a conversation's message history")
    public ConversationDetailDto conversation(@PathVariable UUID id) {
        return assistantService.getConversation(SecurityUtils.requireUserId(), id);
    }

    @DeleteMapping("/conversations/{id}")
    @Operation(summary = "Delete a conversation")
    public MessageResponse deleteConversation(@PathVariable UUID id) {
        assistantService.deleteConversation(SecurityUtils.requireUserId(), id);
        return MessageResponse.of("Conversation deleted");
    }
}
