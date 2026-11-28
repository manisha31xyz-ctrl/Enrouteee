import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Dynamic ride pricing API service.
 * Every price, adjustment and explanation is computed by the backend pricing engine.
 * The frontend NEVER calculates or invents prices.
 */
export const pricingService = {
  /**
   * Estimate a fare from explicit route inputs.
   * @param {{ distanceMiles: number, durationMinutes?: number, seatsAvailable?: number, totalSeats?: number, womenOnly?: boolean, trafficFactor?: number, rideId?: string }} payload
   * @returns {Promise<{ basePrice, demandAdjust, routeAdjust, finalPrice, currency, explanation, dataQuality }>}
   */
  async estimate(payload) {
    // TODO [SPRING BOOT]: Estimate fare from route inputs | POST /api/pricing/estimate | request: PriceEstimateRequest | response: PriceEstimateDto { basePrice, demandAdjust, routeAdjust, finalPrice, currency, explanation, dataQuality }
    const response = await apiClient.post(ENDPOINTS.PRICING.ESTIMATE, payload);
    return response.data;
  },

  /**
   * Suggest a fare for an existing ride.
   * @param {string} rideId
   * @returns {Promise<{ basePrice, demandAdjust, routeAdjust, finalPrice, currency, explanation, dataQuality }>}
   */
  async suggestForRide(rideId) {
    // TODO [SPRING BOOT]: Suggest fare for a ride | GET /api/pricing/rides/{rideId} | response: PriceEstimateDto
    const response = await apiClient.get(ENDPOINTS.PRICING.RIDE(rideId));
    return response.data;
  },
};
