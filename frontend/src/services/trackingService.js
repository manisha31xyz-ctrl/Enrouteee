import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Live ride tracking API service.
 * Real-time updates arrive over STOMP WebSocket (`/topic/ride/{rideId}`); these REST
 * methods cover the initial state, driver GPS publishing, ride lifecycle and share links.
 */
export const trackingService = {
  /**
   * Publish a driver GPS location.
   * @param {string} rideId
   * @param {{ lat: number, lng: number, recordedAt?: string }} payload
   * @returns {Promise<{ rideId, driverId, lat, lng, recordedAt, stale }>}
   */
  async postLocation(rideId, payload) {
    // TODO [SPRING BOOT]: Publish driver location (also broadcasts over WS) | POST /api/tracking/rides/{rideId}/location | request: { lat, lng, recordedAt } | response: LocationDto
    const response = await apiClient.post(ENDPOINTS.TRACKING.LOCATION(rideId), payload);
    return response.data;
  },

  /**
   * Live tracking state for the driver or a booked passenger.
   * @param {string} rideId
   * @returns {Promise<{ rideId, rideStatus, pickupStatus, dropoffStatus, latestLocation, etaMinutes, etaTarget, etaBasis, updatedAt, sharingActive }>}
   */
  async getTracking(rideId) {
    // TODO [SPRING BOOT]: Participant tracking state | GET /api/tracking/rides/{rideId} | response: RideTrackingDto
    const response = await apiClient.get(ENDPOINTS.TRACKING.RIDE(rideId));
    return response.data;
  },

  /**
   * Mark a ride as in progress (driver picks up passengers).
   * @param {string} rideId
   * @returns {Promise<{ rideId, rideStatus, pickupStatus, dropoffStatus }>}
   */
  async startRide(rideId) {
    // TODO [SPRING BOOT]: Start ride | POST /api/tracking/rides/{rideId}/start | response: RideTrackingDto
    const response = await apiClient.post(ENDPOINTS.TRACKING.START(rideId));
    return response.data;
  },

  /**
   * Mark a ride as completed; live tracking and share links are revoked.
   * @param {string} rideId
   * @returns {Promise<{ rideId, rideStatus, pickupStatus, dropoffStatus }>}
   */
  async completeRide(rideId) {
    // TODO [SPRING BOOT]: Complete ride | POST /api/tracking/rides/{rideId}/complete | response: RideTrackingDto
    const response = await apiClient.post(ENDPOINTS.TRACKING.COMPLETE(rideId));
    return response.data;
  },

  /**
   * Create (or rotate) a temporary tracking link for the ride.
   * @param {string} rideId
   * @returns {Promise<{ rideId, token, url, expiresAt }>}
   */
  async createShareLink(rideId) {
    // TODO [SPRING BOOT]: Create share link | POST /api/tracking/rides/{rideId}/share | response: ShareLinkDto
    const response = await apiClient.post(ENDPOINTS.TRACKING.SHARE(rideId));
    return response.data;
  },

  /**
   * Revoke the temporary tracking link for the ride.
   * @param {string} rideId
   * @returns {Promise<{ message: string }>}
   */
  async revokeShareLink(rideId) {
    // TODO [SPRING BOOT]: Revoke share link | DELETE /api/tracking/rides/{rideId}/share | response: { message }
    const response = await apiClient.delete(ENDPOINTS.TRACKING.SHARE(rideId));
    return response.data;
  },

  /**
   * Public read-only view through a temporary tracking link (no account required).
   * @param {string} token
   * @returns {Promise<{ rideId, origin, destination, rideStatus, latestLocation, etaMinutes, etaBasis, updatedAt }>}
   */
  async getSharedView(token) {
    // TODO [SPRING BOOT]: Public shared view | GET /api/tracking/share/{token} | response: SharedTrackingDto
    const response = await apiClient.get(ENDPOINTS.TRACKING.SHARED(token));
    return response.data;
  },
};
