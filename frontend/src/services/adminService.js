import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Admin API service. Every endpoint requires ROLE_ADMIN on the backend; the frontend's
 * role guards are UX-only and never a substitute for backend authorization.
 */
export const adminService = {
  // ------------------------------------------------------------------ analytics
  /**
   * Platform-wide analytics snapshot.
   * @returns {Promise<object>} AnalyticsDto
   */
  async getAnalytics() {
    // TODO [SPRING BOOT]: Analytics snapshot | GET /api/admin/analytics | response: AnalyticsDto
    const response = await apiClient.get(ENDPOINTS.ADMIN.ANALYTICS);
    return response.data;
  },

  /**
   * Runtime/JVM status and configured external providers.
   * @returns {Promise<{ uptimeSeconds, memoryUsedMb, memoryMaxMb, availableProcessors, javaVersion, providersConfigured }>}
   */
  async getSystemStatus() {
    // TODO [SPRING BOOT]: System status | GET /api/admin/system | response: SystemStatusDto
    const response = await apiClient.get(ENDPOINTS.ADMIN.SYSTEM);
    return response.data;
  },

  // ---------------------------------------------------------------------- users
  /**
   * List / search user accounts.
   * @param {{ role?: string, q?: string, page?: number, size?: number, sort?: string }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages, number, size }>}
   */
  async getUsers(params = {}) {
    // TODO [SPRING BOOT]: List users | GET /api/admin/users?role=&q=&page=&size= | response: Page<AdminUserDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.USERS, { params });
    return response.data;
  },

  /**
   * Get a single user account.
   * @param {string} userId
   * @returns {Promise<object>} AdminUserDto
   */
  async getUser(userId) {
    // TODO [SPRING BOOT]: Get user | GET /api/admin/users/{userId} | response: AdminUserDto
    const response = await apiClient.get(ENDPOINTS.ADMIN.USER(userId));
    return response.data;
  },

  /**
   * Update a user's role or active status.
   * @param {string} userId
   * @param {{ role?: string, active?: boolean }} payload
   * @returns {Promise<object>} AdminUserDto
   */
  async updateUser(userId, payload) {
    // TODO [SPRING BOOT]: Update user | PUT /api/admin/users/{userId} | request: { role, active } | response: AdminUserDto
    const response = await apiClient.put(ENDPOINTS.ADMIN.USER(userId), payload);
    return response.data;
  },

  // -------------------------------------------------------------- verifications
  /**
   * List driver verification profiles by status.
   * @param {{ status?: string, page?: number, size?: number }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages }>}
   */
  async getVerifications(params = {}) {
    // TODO [SPRING BOOT]: List verifications | GET /api/admin/verifications?status=&page=&size= | response: Page<DriverProfileDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.VERIFICATIONS, { params });
    return response.data;
  },

  /**
   * Approve or reject a driver's verification.
   * @param {string} driverId
   * @param {{ approve: boolean, note?: string }} payload
   * @returns {Promise<object>} DriverProfileDto
   */
  async decideVerification(driverId, payload) {
    // TODO [SPRING BOOT]: Verification decision | POST /api/admin/verifications/{driverId}/decision | request: { approve, note } | response: DriverProfileDto
    const response = await apiClient.post(ENDPOINTS.ADMIN.VERIFICATION_DECISION(driverId), payload);
    return response.data;
  },

  /**
   * Suspend a driver's verification.
   * @param {string} driverId
   * @param {string} reason
   * @returns {Promise<object>} DriverProfileDto
   */
  async suspendDriver(driverId, reason) {
    // TODO [SPRING BOOT]: Suspend driver | POST /api/admin/verifications/{driverId}/suspend | request: { reason } | response: DriverProfileDto
    const response = await apiClient.post(ENDPOINTS.ADMIN.VERIFICATION_SUSPEND(driverId), { reason });
    return response.data;
  },

  // ------------------------------------------------------------------ vehicles
  /**
   * List registered vehicles.
   * @param {{ verified?: boolean, page?: number, size?: number }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages }>}
   */
  async getVehicles(params = {}) {
    // TODO [SPRING BOOT]: List vehicles | GET /api/admin/vehicles?verified=&page=&size= | response: Page<AdminVehicleDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.VEHICLES, { params });
    return response.data;
  },

  /**
   * Verify or un-verify a vehicle.
   * @param {string} vehicleId
   * @param {boolean} verified
   * @returns {Promise<object>} AdminVehicleDto
   */
  async setVehicleVerified(vehicleId, verified) {
    // TODO [SPRING BOOT]: Verify vehicle | POST /api/admin/vehicles/{vehicleId}/verify | request: { verified } | response: AdminVehicleDto
    const response = await apiClient.post(ENDPOINTS.ADMIN.VEHICLE_VERIFY(vehicleId), { verified });
    return response.data;
  },

  // --------------------------------------------------------------------- rides
  /**
   * Monitor rides.
   * @param {{ status?: string, page?: number, size?: number }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages }>}
   */
  async getRides(params = {}) {
    // TODO [SPRING BOOT]: List rides | GET /api/admin/rides?status=&page=&size= | response: Page<RideDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.RIDES, { params });
    return response.data;
  },

  /**
   * Administratively cancel a ride.
   * @param {string} rideId
   * @param {string} [reason]
   * @returns {Promise<object>} RideDto
   */
  async cancelRide(rideId, reason) {
    // TODO [SPRING BOOT]: Admin cancel ride | POST /api/admin/rides/{rideId}/cancel | request: { reason } | response: RideDto
    const response = await apiClient.post(ENDPOINTS.ADMIN.RIDE_CANCEL(rideId), { reason });
    return response.data;
  },

  // ------------------------------------------------------------------ bookings
  /**
   * Monitor bookings.
   * @param {{ status?: string, page?: number, size?: number }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages }>}
   */
  async getBookings(params = {}) {
    // TODO [SPRING BOOT]: List bookings | GET /api/admin/bookings?status=&page=&size= | response: Page<BookingDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.BOOKINGS, { params });
    return response.data;
  },

  // -------------------------------------------------- cancellation disputes
  /**
   * List disputed cancellations.
   * @returns {Promise<Array<object>>} CancellationDto[]
   */
  async getDisputes() {
    // TODO [SPRING BOOT]: Disputed cancellations | GET /api/admin/cancellations/disputes | response: List<CancellationDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.DISPUTES);
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Resolve a cancellation dispute.
   * @param {string} cancellationId
   * @param {{ upheld: boolean, note?: string }} payload
   * @returns {Promise<object>} CancellationDto
   */
  async resolveDispute(cancellationId, payload) {
    // TODO [SPRING BOOT]: Resolve dispute | POST /api/admin/cancellations/{cancellationId}/resolve | request: { upheld, note } | response: CancellationDto
    const response = await apiClient.post(ENDPOINTS.ADMIN.DISPUTE_RESOLVE(cancellationId), payload);
    return response.data;
  },

  // -------------------------------------------------------------- compensation
  /**
   * List recorded compensation rows.
   * @param {{ page?: number, size?: number }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages }>}
   */
  async getCompensations(params = {}) {
    // TODO [SPRING BOOT]: List compensations | GET /api/admin/compensations?page=&size= | response: Page<CompensationDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.COMPENSATIONS, { params });
    return response.data;
  },

  /**
   * Update a compensation row's status.
   * @param {string} compensationId
   * @param {string} status
   * @returns {Promise<object>} CompensationDto
   */
  async updateCompensationStatus(compensationId, status) {
    // TODO [SPRING BOOT]: Update compensation status | PATCH /api/admin/compensations/{id} | request: { status } | response: CompensationDto
    const response = await apiClient.patch(ENDPOINTS.ADMIN.COMPENSATION(compensationId), { status });
    return response.data;
  },

  // --------------------------------------------------------- review moderation
  /**
   * List review analyses.
   * @param {{ status?: string, page?: number, size?: number }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages }>}
   */
  async getReviews(params = {}) {
    // TODO [SPRING BOOT]: List reviews | GET /api/admin/reviews?status=&page=&size= | response: Page<AdminReviewDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.REVIEWS, { params });
    return response.data;
  },

  /**
   * List reviews awaiting moderation (flagged / fraud queue).
   * @param {{ page?: number, size?: number }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages }>}
   */
  async getFlaggedReviews(params = {}) {
    // TODO [SPRING BOOT]: Flagged reviews | GET /api/admin/reviews/flagged?page=&size= | response: Page<AdminReviewDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.FLAGGED_REVIEWS, { params });
    return response.data;
  },

  /**
   * Approve or reject a flagged review.
   * @param {string} reviewId
   * @param {{ decision: string, note?: string }} payload
   * @returns {Promise<object>} AdminReviewDto
   */
  async moderateReview(reviewId, payload) {
    // TODO [SPRING BOOT]: Moderate review | POST /api/admin/reviews/{reviewId}/moderate | request: { decision, note } | response: AdminReviewDto
    const response = await apiClient.post(ENDPOINTS.ADMIN.MODERATE_REVIEW(reviewId), payload);
    return response.data;
  },

  // ------------------------------------------------------------ safety monitor
  /**
   * Monitor SOS events and safety reports.
   * @param {{ page?: number, size?: number }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages }>}
   */
  async getSafetyEvents(params = {}) {
    // TODO [SPRING BOOT]: Safety events | GET /api/admin/safety-events?page=&size= | response: Page<SafetyEventDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.SAFETY_EVENTS, { params });
    return response.data;
  },

  // -------------------------------------------------------------- config/system
  /**
   * Get the currently effective pricing configuration.
   * @returns {Promise<{ perMile, perMinute, fuelPerMile, minPrice, maxPrice, maxMultiplier, minMultiplier }>}
   */
  async getPricingConfig() {
    // TODO [SPRING BOOT]: Pricing config | GET /api/admin/pricing | response: PricingConfigDto
    const response = await apiClient.get(ENDPOINTS.ADMIN.PRICING);
    return response.data;
  },

  /**
   * List administrative and security audit log entries.
   * @param {{ page?: number, size?: number }} params
   * @returns {Promise<{ content: object[], totalElements, totalPages }>}
   */
  async getAuditLogs(params = {}) {
    // TODO [SPRING BOOT]: Audit logs | GET /api/admin/audit-logs?page=&size= | response: Page<AuditLogDto>
    const response = await apiClient.get(ENDPOINTS.ADMIN.AUDIT_LOGS, { params });
    return response.data;
  },
};
