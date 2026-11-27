import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Bookings API service.
 */
export const bookingService = {
  /**
   * Create a new seat booking on a ride.
   * @param {import('./types').CreateBookingRequestDto} payload
   * @returns {Promise<import('./types').BookingDto>}
   */
  async createBooking(payload) {
    // TODO [SPRING BOOT]: Validate available seats atomically (pessimistic lock or optimistic version), decrement seats if instantBook, create Booking | POST /api/bookings | request: { rideId, seats, notes, paymentMethod } | response: BookingDto
    const response = await apiClient.post(ENDPOINTS.BOOKINGS.BASE, payload);
    return response.data;
  },

  /**
   * Fetch all bookings made by the authenticated passenger.
   * @returns {Promise<import('./types').BookingDto[]>}
   */
  async getMyBookings() {
    // TODO [SPRING BOOT]: Return all bookings for authenticated passenger ordered by departure date | GET /api/bookings/my | request: none (JWT subject) | response: List<BookingDto>
    const response = await apiClient.get(ENDPOINTS.BOOKINGS.MY_BOOKINGS);
    return response.data;
  },

  /**
   * Fetch a single booking by ID (for ticket/confirmation view).
   * @param {string} id
   * @returns {Promise<import('./types').BookingDto>}
   */
  async getBookingById(id) {
    // TODO [SPRING BOOT]: Get booking details verifying requester is the passenger or ride driver | GET /api/bookings/{id} | request: path param id | response: BookingDto
    const response = await apiClient.get(ENDPOINTS.BOOKINGS.BY_ID(id));
    return response.data;
  },

  /**
   * Cancel a passenger booking and restore available seats.
   * @param {string} id
   * @returns {Promise<import('./types').BookingDto>}
   */
  async cancelBooking(id) {
    // TODO [SPRING BOOT]: Cancel booking (passenger only) and restore seats on associated Ride | PATCH /api/bookings/{id}/cancel | request: path param id | response: BookingDto
    const response = await apiClient.patch(ENDPOINTS.BOOKINGS.CANCEL(id));
    return response.data;
  },

  /**
   * Accept a passenger booking request (driver only).
   * @param {string} id
   * @returns {Promise<import('./types').BookingDto>}
   */
  async acceptBooking(id) {
    // TODO [SPRING BOOT]: Accept pending booking (verify requester is ride driver and seats remain) | PATCH /api/bookings/{id}/accept | request: path param id | response: BookingDto
    const response = await apiClient.patch(ENDPOINTS.BOOKINGS.ACCEPT(id));
    return response.data;
  },

  /**
   * Reject a passenger booking request (driver only).
   * @param {string} id
   * @returns {Promise<import('./types').BookingDto>}
   */
  async rejectBooking(id) {
    // TODO [SPRING BOOT]: Reject pending booking (verify requester is ride driver) | PATCH /api/bookings/{id}/reject | request: path param id | response: BookingDto
    const response = await apiClient.patch(ENDPOINTS.BOOKINGS.REJECT(id));
    return response.data;
  },
};
