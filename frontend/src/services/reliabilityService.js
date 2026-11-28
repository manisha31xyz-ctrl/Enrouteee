import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Driver reliability API service.
 * Scores, categories and factor explanations are produced entirely by the backend model.
 */
export const reliabilityService = {
  /**
   * Compute the authenticated driver's reliability score.
   * @returns {Promise<{ driverId, score, category, sampleSize, factors, method, explanation }>}
   */
  async getMyReliability() {
    // TODO [SPRING BOOT]: Compute my reliability | GET /api/ai/reliability/me | response: ReliabilityDto
    const response = await apiClient.get(ENDPOINTS.AI.RELIABILITY_ME);
    return response.data;
  },

  /**
   * Get the most recent reliability assessment for a driver.
   * @param {string} driverId
   * @returns {Promise<{ driverId, score, category, sampleSize, factors, method, explanation }>}
   */
  async getDriverReliability(driverId) {
    // TODO [SPRING BOOT]: Latest reliability for a driver | GET /api/ai/reliability/{driverId} | response: ReliabilityDto
    const response = await apiClient.get(ENDPOINTS.AI.RELIABILITY(driverId));
    return response.data;
  },
};
