import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Rides API service.
 */
export const rideService = {
  /**
   * Search available rides with optional filter and pagination params.
   * @param {{ from?: string, to?: string, date?: string, seats?: number, instantBook?: boolean, maxPrice?: number, sortBy?: string, page?: number, size?: number }} params
   * @returns {Promise<import('./types').RideDto[] | { content: import('./types').RideDto[], totalElements: number, totalPages: number }>}
   */
  async searchRides(params = {}) {
    // TODO [SPRING BOOT]: Search active rides with Spring Data JPA Specification + Pageable (supports from, to, date, seats, instantBook, maxPrice, sort, page, size) | GET /api/rides | request: query params (from, to, date, seats, instantBook, maxPrice, sort, page, size) | response: Page<RideDto> or List<RideDto>
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const response = await apiClient.get(ENDPOINTS.RIDES.BASE, { params: cleanParams });
    return response.data;
  },

  /**
   * Fetch full details for a single ride by ID.
   * @param {string} id
   * @returns {Promise<import('./types').RideDto>}
   */
  async getRideById(id) {
    // TODO [SPRING BOOT]: Get single ride details including driver info, vehicle, and preferences | GET /api/rides/{id} | request: path param id | response: RideDto
    const response = await apiClient.get(ENDPOINTS.RIDES.BY_ID(id));
    return response.data;
  },

  /**
   * Publish a new carpool ride (driver only).
   * @param {import('./types').CreateRideRequestDto} payload
   * @returns {Promise<import('./types').RideDto>}
   */
  async createRide(payload) {
    // TODO [SPRING BOOT]: Create a new ride (requires ROLE_DRIVER or ROLE_BOTH via @PreAuthorize) | POST /api/rides | request: CreateRideRequestDto | response: RideDto
    const response = await apiClient.post(ENDPOINTS.RIDES.BASE, payload);
    return response.data;
  },

  /**
   * Update an existing ride owned by the authenticated driver.
   * @param {string} id
   * @param {Partial<import('./types').CreateRideRequestDto>} payload
   * @returns {Promise<import('./types').RideDto>}
   */
  async updateRide(id, payload) {
    // TODO [SPRING BOOT]: Update ride details after verifying authenticated user is the ride driver | PUT /api/rides/{id} | request: CreateRideRequestDto | response: RideDto
    const response = await apiClient.put(ENDPOINTS.RIDES.BY_ID(id), payload);
    return response.data;
  },

  /**
   * Cancel or delete a ride owned by the authenticated driver.
   * @param {string} id
   * @returns {Promise<void>}
   */
  async deleteRide(id) {
    // TODO [SPRING BOOT]: Cancel/delete ride owned by driver and notify/update affected bookings | DELETE /api/rides/{id} | request: path param id | response: 204 No Content or { message }
    const response = await apiClient.delete(ENDPOINTS.RIDES.BY_ID(id));
    return response.data;
  },

  /**
   * Fetch all rides published by the authenticated driver (with passenger booking requests).
   * @returns {Promise<import('./types').RideDto[]>}
   */
  async getMyRides() {
    // TODO [SPRING BOOT]: Return rides created by current authenticated driver including nested passenger bookings | GET /api/rides/my | request: none (JWT subject) | response: List<RideDto>
    const response = await apiClient.get(ENDPOINTS.RIDES.MY_RIDES);
    return response.data;
  },

  /**
   * Fetch popular / featured routes for the landing page.
   * @returns {Promise<Array<{ origin: string, destination: string, startingPrice?: number, activeCount?: number }>>}
   */
  async getPopularRoutes() {
    // TODO [SPRING BOOT]: Return aggregated popular routes based on active rides | GET /api/rides/popular | request: none | response: List<{ origin, destination, startingPrice, activeCount }>
    const response = await apiClient.get(ENDPOINTS.RIDES.POPULAR);
    return response.data;
  },
};
