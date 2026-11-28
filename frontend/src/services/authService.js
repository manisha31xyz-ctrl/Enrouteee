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
   * @returns {Promise<{ message: string }>}
   */
  async logout() {
    // TODO [SPRING BOOT]: Revoke all refresh tokens for the current user | POST /api/auth/logout | request: none (JWT subject) | response: { message }
    const response = await apiClient.post(ENDPOINTS.AUTH.LOGOUT);
    return response.data;
  },

  /**
   * Confirm an email address using the verification token from the email link.
   * @param {string} token
   * @returns {Promise<{ message: string }>}
   */
  async verifyEmail(token) {
    // TODO [SPRING BOOT]: Confirm email via verification token | POST /api/auth/verify-email?token=... | request: query param token | response: { message }
    const response = await apiClient.post(ENDPOINTS.AUTH.VERIFY_EMAIL, null, { params: { token } });
    return response.data;
  },

  /**
   * Resend the email verification message.
   * @param {string} email
   * @returns {Promise<{ message: string }>}
   */
  async resendVerification(email) {
    // TODO [SPRING BOOT]: Resend verification, always returns generic message | POST /api/auth/resend-verification | request: { email } | response: { message }
    const response = await apiClient.post(ENDPOINTS.AUTH.RESEND_VERIFICATION, { email });
    return response.data;
  },

  /**
   * Request a password reset link.
   * @param {{ email: string }} payload
   * @returns {Promise<{ message: string }>}
   */
  async forgotPassword(payload) {
    // TODO [SPRING BOOT]: Send password reset link if account exists | POST /api/auth/forgot-password | request: { email } | response: { message }
    const response = await apiClient.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, payload);
    return response.data;
  },

  /**
   * Reset the password using the reset token from the email link.
   * @param {{ token: string, newPassword: string }} payload
   * @returns {Promise<{ message: string }>}
   */
  async resetPassword(payload) {
    // TODO [SPRING BOOT]: Reset password via token | POST /api/auth/reset-password | request: { token, newPassword } | response: { message }
    const response = await apiClient.post(ENDPOINTS.AUTH.RESET_PASSWORD, payload);
    return response.data;
  },
};
