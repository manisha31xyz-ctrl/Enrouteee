import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Authentication API service.
 */
export const authService = {
  /**
   * Register a new user account.
   * @param {import('./types').RegisterRequestDto} payload
   * @returns {Promise<import('./types').AuthResponseDto>}
   */
  async register(payload) {
    // TODO [SPRING BOOT]: Register user, hash password with BCrypt, assign role (PASSENGER/DRIVER/BOTH), and return JWT + user profile | POST /api/auth/register | request: { fullName, email, password, phone, role } | response: { token, refreshToken, tokenType, user }
    const response = await apiClient.post(ENDPOINTS.AUTH.REGISTER, payload);
    return response.data;
  },

  /**
   * Authenticate user credentials and issue JWT.
   * @param {import('./types').LoginRequestDto} payload
   * @returns {Promise<import('./types').AuthResponseDto>}
   */
  async login(payload) {
    // TODO [SPRING BOOT]: Authenticate user via AuthenticationManager and generate JWT access + refresh tokens | POST /api/auth/login | request: { email, password } | response: { token, refreshToken, tokenType, user }
    const response = await apiClient.post(ENDPOINTS.AUTH.LOGIN, payload);
    return response.data;
  },

  /**
   * Invalidate refresh token / server-side session on logout.
   * @returns {Promise<void>}
   */
  async logout() {
    // TODO [SPRING BOOT]: Optional token revocation or refresh token deletion on logout | POST /api/auth/logout | request: {} | response: { message }
    const response = await apiClient.post(ENDPOINTS.AUTH.LOGOUT);
    return response.data;
  },
};
