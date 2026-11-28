import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * AI conversational travel assistant API service.
 * The backend owns intent detection, tool execution and reply generation; the frontend
 * only renders replies and clearly separates suggestions from confirmed actions.
 */
export const assistantService = {
  /**
   * Send a message to the travel assistant.
   * @param {{ message: string, conversationId?: string }} payload
   * @returns {Promise<{ conversationId, reply, intent, source, missingFields, requiresConfirmation, toolResults, createdAt }>}
   */
  async chat(payload) {
    // TODO [SPRING BOOT]: Assistant chat turn | POST /api/ai/assistant/chat | request: { message, conversationId } | response: ChatResponse
    const response = await apiClient.post(ENDPOINTS.AI.ASSISTANT_CHAT, payload);
    return response.data;
  },

  /**
   * List the authenticated user's conversations.
   * @returns {Promise<Array<{ id, createdAt, updatedAt, messageCount, lastMessage }>>}
   */
  async getConversations() {
    // TODO [SPRING BOOT]: List conversations | GET /api/ai/assistant/conversations | response: List<ConversationSummaryDto>
    const response = await apiClient.get(ENDPOINTS.AI.CONVERSATIONS);
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Read a conversation's message history.
   * @param {string} id
   * @returns {Promise<{ id, createdAt, updatedAt, messages }>}
   */
  async getConversation(id) {
    // TODO [SPRING BOOT]: Conversation detail | GET /api/ai/assistant/conversations/{id} | response: ConversationDetailDto
    const response = await apiClient.get(ENDPOINTS.AI.CONVERSATION(id));
    return response.data;
  },

  /**
   * Delete a conversation.
   * @param {string} id
   * @returns {Promise<{ message: string }>}
   */
  async deleteConversation(id) {
    // TODO [SPRING BOOT]: Delete conversation | DELETE /api/ai/assistant/conversations/{id} | response: { message }
    const response = await apiClient.delete(ENDPOINTS.AI.CONVERSATION(id));
    return response.data;
  },
};
