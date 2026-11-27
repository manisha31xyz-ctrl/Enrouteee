import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Lookup service — option lists used by search and publish forms.
 * Every getter resolves to an array (empty when the backend has no data),
 * so callers can gracefully fall back to a free-text input.
 */
export const lookupService = {
  /**
   * Distinct city names for departure / destination inputs.
   * @returns {Promise<string[]>}
   */
  async getCities() {
    // TODO [SPRING BOOT]: Return distinct origin/destination city names for search and publish dropdowns | GET /api/rides/cities | request: none | response: List<String>
    const response = await apiClient.get(ENDPOINTS.RIDES.CITIES);
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Supported vehicle types for filters and publish forms.
   * @returns {Promise<string[]>}
   */
  async getVehicleTypes() {
    // TODO [SPRING BOOT]: Return supported vehicle categories/types for filters and publish forms | GET /api/rides/vehicle-types | request: none | response: List<String>
    const response = await apiClient.get(ENDPOINTS.RIDES.VEHICLE_TYPES);
    return Array.isArray(response.data) ? response.data : [];
  },
};
