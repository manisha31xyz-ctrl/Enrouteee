/**
 * Centralized Spring Boot REST API endpoint paths.
 * Update paths here to match your Spring Boot @RequestMapping controllers.
 */
export const ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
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
};
