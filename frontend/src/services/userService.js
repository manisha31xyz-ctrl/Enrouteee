import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * User & Profile API service.
 */
export const userService = {
  /**
   * Fetch authenticated user's profile and vehicle details.
   * @returns {Promise<import('./types').UserDto>}
   */
  async getMe() {
    // TODO [SPRING BOOT]: Return current authenticated user's profile including vehicle details | GET /api/users/me | request: none (JWT subject) | response: { id, fullName, email, phone, bio, avatarUrl, role, emailVerified, phoneVerified, idVerified, rating, totalRides, vehicle }
    const response = await apiClient.get(ENDPOINTS.USERS.ME);
    return response.data;
  },

  /**
   * Update authenticated user's profile details.
   * @param {Partial<import('./types').UserDto>} payload
   * @returns {Promise<import('./types').UserDto>}
   */
  async updateMe(payload) {
    // TODO [SPRING BOOT]: Update authenticated user profile fields | PUT /api/users/me | request: { fullName, phone, bio, role } | response: UserDto
    const response = await apiClient.put(ENDPOINTS.USERS.ME, payload);
    return response.data;
  },

  /**
   * Upload profile avatar image.
   * @param {File} file
   * @returns {Promise<{ avatarUrl: string }>}
   */
  async uploadAvatar(file) {
    // TODO [SPRING BOOT]: Handle multipart file upload for user avatar, store in S3/local storage, and update User.avatarUrl | POST /api/users/me/avatar | request: FormData(file) | response: { avatarUrl }
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post(ENDPOINTS.USERS.AVATAR, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Create or update authenticated driver's vehicle details.
   * @param {import('./types').VehicleDto} payload
   * @returns {Promise<import('./types').VehicleDto>}
   */
  async upsertVehicle(payload) {
    // TODO [SPRING BOOT]: Save or update driver vehicle details (requires DRIVER or BOTH role) | PUT /api/users/me/vehicle | request: { make, model, year, color, licensePlate, seats } | response: VehicleDto
    const response = await apiClient.put(ENDPOINTS.USERS.VEHICLE, payload);
    return response.data;
  },
};
