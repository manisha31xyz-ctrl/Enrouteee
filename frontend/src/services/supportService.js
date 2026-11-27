import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Contact & Support API service.
 */
export const supportService = {
  /**
   * Submit a contact or help inquiry message.
   * @param {{ name: string, email: string, subject: string, message: string }} payload
   * @returns {Promise<{ message: string }>}
   */
  async submitContactForm(payload) {
    // TODO [SPRING BOOT]: Send contact support email or save support ticket in database | POST /api/contact | request: { name, email, subject, message } | response: { message }
    const response = await apiClient.post(ENDPOINTS.SUPPORT.CONTACT, payload);
    return response.data;
  },
};
