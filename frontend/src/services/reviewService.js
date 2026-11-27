import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Ratings & Reviews API service.
 */
export const reviewService = {
  /**
   * Submit a rating and review after a completed ride.
   * @param {import('./types').CreateReviewRequestDto} payload
   * @returns {Promise<import('./types').ReviewDto>}
   */
  async createReview(payload) {
    // TODO [SPRING BOOT]: Save review for a completed ride/booking and recalculate target user's average rating | POST /api/reviews | request: { rideId, targetUserId, rating, comment } | response: ReviewDto
    const response = await apiClient.post(ENDPOINTS.REVIEWS.BASE, payload);
    return response.data;
  },

  /**
   * Fetch all reviews received by a specific user (driver or passenger).
   * @param {string} userId
   * @returns {Promise<import('./types').ReviewDto[]>}
   */
  async getUserReviews(userId) {
    // TODO [SPRING BOOT]: Get paginated or full list of reviews for a user by userId | GET /api/reviews/user/{userId} | request: path param userId | response: List<ReviewDto>
    const response = await apiClient.get(ENDPOINTS.REVIEWS.BY_USER(userId));
    return response.data;
  },
};
