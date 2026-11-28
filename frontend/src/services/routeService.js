import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Intelligent route recommendation API service.
 * Backed by the backend's route optimizer (common-route detection, DBSCAN hotspots,
 * and explainable multi-leg route planning). All route data is produced by the backend —
 * the frontend never computes routes itself.
 */
export const routeService = {
  /**
   * Recommend a route (with alternatives) between two locations.
   * @param {{ origin: string, destination: string, departureAfter?: string, maxAlternatives?: number }} payload
   * @returns {Promise<{ origin, destination, recommended, alternatives, dataQuality, explanation, generatedAt }>}
   */
  async plan(payload) {
    // TODO [SPRING BOOT]: Recommend optimized route + alternatives | POST /api/routes/plan | request: { origin, destination, departureAfter, maxAlternatives } | response: { origin, destination, recommended(RouteOptionDto), alternatives[], dataQuality, explanation, generatedAt }
    const response = await apiClient.post(ENDPOINTS.ROUTES.PLAN, payload);
    return response.data;
  },

  /**
   * Detect the most common origin → destination routes on the platform.
   * @param {number} [limit=10]
   * @returns {Promise<Array<{ origin, destination, activeRideCount, startingPrice, averageDistanceMiles }>>}
   */
  async getCommonRoutes(limit = 10) {
    // TODO [SPRING BOOT]: Most common routes | GET /api/routes/common?limit= | response: List<CommonRouteDto>
    const response = await apiClient.get(ENDPOINTS.ROUTES.COMMON, { params: { limit } });
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Geographic pickup hotspots detected via clustering.
   * @param {number} [limit=10]
   * @returns {Promise<Array<{ label, centroidLat, centroidLng, rideCount, memberLocations }>>}
   */
  async getHotspots(limit = 10) {
    // TODO [SPRING BOOT]: Pickup hotspots (DBSCAN) | GET /api/routes/hotspots?limit= | response: List<RouteHotspotDto>
    const response = await apiClient.get(ENDPOINTS.ROUTES.HOTSPOTS, { params: { limit } });
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Submit feedback about a ride's route.
   * @param {{ rideId: string, rating: number, comment?: string }} payload
   * @returns {Promise<{ id, rideId, userId, rating, comment, createdAt }>}
   */
  async submitFeedback(payload) {
    // TODO [SPRING BOOT]: Persist route feedback | POST /api/routes/feedback | request: { rideId, rating, comment } | response: RouteFeedbackDto
    const response = await apiClient.post(ENDPOINTS.ROUTES.FEEDBACK, payload);
    return response.data;
  },

  /**
   * List route feedback submitted for a ride.
   * @param {string} rideId
   * @returns {Promise<Array<{ id, rideId, userId, rating, comment, createdAt }>>}
   */
  async getRideFeedback(rideId) {
    // TODO [SPRING BOOT]: List route feedback for a ride | GET /api/routes/rides/{rideId}/feedback | response: List<RouteFeedbackDto>
    const response = await apiClient.get(ENDPOINTS.ROUTES.RIDE_FEEDBACK(rideId));
    return Array.isArray(response.data) ? response.data : [];
  },
};
