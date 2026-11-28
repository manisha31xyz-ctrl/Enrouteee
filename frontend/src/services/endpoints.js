/**
 * Centralized REST API endpoint paths (Spring Boot backend).
 *
 * Base URL is applied by `apiClient` (VITE_API_BASE_URL, default `/api`).
 * Keep every path here so services stay thin and the contract is easy to audit.
 */
export const ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    VERIFY_EMAIL: '/auth/verify-email',
    RESEND_VERIFICATION: '/auth/resend-verification',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
  },
  USERS: {
    ME: '/users/me',
    AVATAR: '/users/me/avatar',
    VEHICLE: '/users/me/vehicle',
  },
  RIDES: {
    BASE: '/rides',
    BY_ID: (id) => `/rides/${id}`,
    MY_RIDES: '/rides/my',
    POPULAR: '/rides/popular',
    CITIES: '/rides/cities',
    VEHICLE_TYPES: '/rides/vehicle-types',
  },
  BOOKINGS: {
    BASE: '/bookings',
    MY_BOOKINGS: '/bookings/my',
    BY_ID: (id) => `/bookings/${id}`,
    CANCEL: (id) => `/bookings/${id}/cancel`,
    ACCEPT: (id) => `/bookings/${id}/accept`,
    REJECT: (id) => `/bookings/${id}/reject`,
  },
  REVIEWS: {
    BASE: '/reviews',
    BY_USER: (userId) => `/reviews/user/${userId}`,
  },
  SUPPORT: {
    CONTACT: '/contact',
  },
  ROUTES: {
    PLAN: '/routes/plan',
    COMMON: '/routes/common',
    HOTSPOTS: '/routes/hotspots',
    FEEDBACK: '/routes/feedback',
    RIDE_FEEDBACK: (rideId) => `/routes/rides/${rideId}/feedback`,
  },
  PRICING: {
    ESTIMATE: '/pricing/estimate',
    RIDE: (rideId) => `/pricing/rides/${rideId}`,
  },
  DRIVERS: {
    ME: '/drivers/me',
    DOCUMENTS: '/drivers/me/documents',
    SUBMIT: '/drivers/me/submit',
    HISTORY: '/drivers/me/history',
  },
  // NOTE: /api/pricing/estimate and /api/routes/plan are POST endpoints; see services below.
  // NOTE: the backend has no REST endpoint to list notifications (NotificationService is
  //       fire-and-forget/internal only). The UI does not fake this — it surfaces the
  //       dependency where notifications would appear. See docs/BACKEND_INTEGRATION notes.
  SAFETY: {
    CONTACTS: '/safety/contacts',
    CONTACT_BY_ID: (id) => `/safety/contacts/${id}`,
    SOS: '/safety/sos',
    REPORT: '/safety/report',
    EVENTS: '/safety/events',
    ALL_EVENTS: '/safety/events/all',
  },
  TRACKING: {
    LOCATION: (rideId) => `/tracking/rides/${rideId}/location`,
    RIDE: (rideId) => `/tracking/rides/${rideId}`,
    START: (rideId) => `/tracking/rides/${rideId}/start`,
    COMPLETE: (rideId) => `/tracking/rides/${rideId}/complete`,
    SHARE: (rideId) => `/tracking/rides/${rideId}/share`,
    SHARED: (token) => `/tracking/share/${token}`,
  },
  AI: {
    ASSISTANT_CHAT: '/ai/assistant/chat',
    CONVERSATIONS: '/ai/assistant/conversations',
    CONVERSATION: (id) => `/ai/assistant/conversations/${id}`,
    RELIABILITY_ME: '/ai/reliability/me',
    RELIABILITY: (driverId) => `/ai/reliability/${driverId}`,
  },
  ADMIN: {
    ANALYTICS: '/admin/analytics',
    SYSTEM: '/admin/system',
    USERS: '/admin/users',
    USER: (userId) => `/admin/users/${userId}`,
    VERIFICATIONS: '/admin/verifications',
    VERIFICATION_DECISION: (driverId) => `/admin/verifications/${driverId}/decision`,
    VERIFICATION_SUSPEND: (driverId) => `/admin/verifications/${driverId}/suspend`,
    VEHICLES: '/admin/vehicles',
    VEHICLE_VERIFY: (vehicleId) => `/admin/vehicles/${vehicleId}/verify`,
    RIDES: '/admin/rides',
    RIDE_CANCEL: (rideId) => `/admin/rides/${rideId}/cancel`,
    BOOKINGS: '/admin/bookings',
    DISPUTES: '/admin/cancellations/disputes',
    DISPUTE_RESOLVE: (cancellationId) => `/admin/cancellations/${cancellationId}/resolve`,
    COMPENSATIONS: '/admin/compensations',
    COMPENSATION: (compensationId) => `/admin/compensations/${compensationId}`,
    REVIEWS: '/admin/reviews',
    FLAGGED_REVIEWS: '/admin/reviews/flagged',
    MODERATE_REVIEW: (reviewId) => `/admin/reviews/${reviewId}/moderate`,
    SAFETY_EVENTS: '/admin/safety-events',
    PRICING: '/admin/pricing',
    AUDIT_LOGS: '/admin/audit-logs',
  },
};
