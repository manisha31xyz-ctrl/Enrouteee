import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Safety API service — emergency contacts, SOS, incident reports and safety events.
 */
export const safetyService = {
  /**
   * List the authenticated user's emergency contacts.
   * @returns {Promise<Array<{ id, name, phone, email, relationship, createdAt }>>}
   */
  async getContacts() {
    // TODO [SPRING BOOT]: List emergency contacts | GET /api/safety/contacts | response: List<EmergencyContactDto>
    const response = await apiClient.get(ENDPOINTS.SAFETY.CONTACTS);
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Add an emergency contact.
   * @param {{ name: string, phone: string, email?: string, relationship?: string }} payload
   * @returns {Promise<{ id, name, phone, email, relationship, createdAt }>}
   */
  async addContact(payload) {
    // TODO [SPRING BOOT]: Add emergency contact | POST /api/safety/contacts | request: { name, phone, email, relationship } | response: EmergencyContactDto
    const response = await apiClient.post(ENDPOINTS.SAFETY.CONTACTS, payload);
    return response.data;
  },

  /**
   * Update an emergency contact.
   * @param {string} id
   * @param {{ name: string, phone: string, email?: string, relationship?: string }} payload
   * @returns {Promise<{ id, name, phone, email, relationship, createdAt }>}
   */
  async updateContact(id, payload) {
    // TODO [SPRING BOOT]: Update emergency contact | PUT /api/safety/contacts/{id} | response: EmergencyContactDto
    const response = await apiClient.put(ENDPOINTS.SAFETY.CONTACT_BY_ID(id), payload);
    return response.data;
  },

  /**
   * Delete an emergency contact.
   * @param {string} id
   * @returns {Promise<{ message: string }>}
   */
  async deleteContact(id) {
    // TODO [SPRING BOOT]: Delete emergency contact | DELETE /api/safety/contacts/{id} | response: { message }
    const response = await apiClient.delete(ENDPOINTS.SAFETY.CONTACT_BY_ID(id));
    return response.data;
  },

  /**
   * Trigger an SOS: notify emergency contacts, share live location and record the event.
   * @param {{ rideId?: string, message?: string, latitude?: number, longitude?: number }} [payload]
   * @returns {Promise<{ eventId, rideId, type, trackingPath, recipientStatuses, createdAt }>}
   */
  async triggerSos(payload = {}) {
    // TODO [SPRING BOOT]: Trigger SOS | POST /api/safety/sos | request: { rideId, message, latitude, longitude } | response: SosResponse
    const response = await apiClient.post(ENDPOINTS.SAFETY.SOS, payload);
    return response.data;
  },

  /**
   * File a non-emergency safety incident report.
   * @param {{ rideId?: string, targetUserId?: string, category: string, description: string }} payload
   * @returns {Promise<{ id, rideId, type, note, trackingPath, notifyStatus, createdAt }>}
   */
  async reportIncident(payload) {
    // TODO [SPRING BOOT]: Safety report | POST /api/safety/report | request: { rideId, targetUserId, category, description } | response: SafetyEventDto
    const response = await apiClient.post(ENDPOINTS.SAFETY.REPORT, payload);
    return response.data;
  },

  /**
   * List the authenticated user's own safety events.
   * @returns {Promise<Array<{ id, rideId, type, note, trackingPath, notifyStatus, createdAt }>>}
   */
  async getMyEvents() {
    // TODO [SPRING BOOT]: My safety events | GET /api/safety/events | response: List<SafetyEventDto>
    const response = await apiClient.get(ENDPOINTS.SAFETY.EVENTS);
    return Array.isArray(response.data) ? response.data : [];
  },
};
