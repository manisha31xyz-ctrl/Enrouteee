/**
 * @fileoverview JSDoc Type Definitions for Enroute Carpooling Spring Boot DTOs.
 * Align your Spring Boot Request/Response DTOs with these structures.
 */

/**
 * @typedef {'PASSENGER' | 'DRIVER' | 'BOTH'} UserRole
 */

/**
 * @typedef {Object} VehicleDto
 * @property {string} [id] - Vehicle UUID/ID
 * @property {string} make - Vehicle manufacturer
 * @property {string} model - Vehicle model
 * @property {number} year - Manufacturing year
 * @property {string} color - Exterior color
 * @property {string} licensePlate - License plate number
 * @property {number} seats - Total passenger capacity
 * @property {boolean} [verified] - Verification status
 */

/**
 * @typedef {Object} UserDto
 * @property {string} id - User ID
 * @property {string} fullName - Full name
 * @property {string} email - Email address
 * @property {string} [phone] - Contact phone number
 * @property {string} [bio] - Short user bio
 * @property {string} [avatarUrl] - Profile photo URL
 * @property {UserRole} role - User role
 * @property {boolean} [emailVerified] - Email verification flag
 * @property {boolean} [phoneVerified] - Phone verification flag
 * @property {boolean} [idVerified] - Government ID verification flag
 * @property {number} [rating] - Average rating (0 - 5)
 * @property {number} [totalRides] - Total completed rides
 * @property {VehicleDto} [vehicle] - Registered driver vehicle
 * @property {string} [createdAt] - ISO timestamp
 */

/**
 * @typedef {Object} AuthResponseDto
 * @property {string} token - JWT Bearer access token
 * @property {string} [refreshToken] - Optional refresh token
 * @property {string} [tokenType] - Usually "Bearer"
 * @property {UserDto} user - Authenticated user profile
 */

/**
 * @typedef {Object} RegisterRequestDto
 * @property {string} fullName
 * @property {string} email
 * @property {string} password
 * @property {string} [phone]
 * @property {UserRole} role
 */

/**
 * @typedef {Object} LoginRequestDto
 * @property {string} email
 * @property {string} password
 */

/**
 * @typedef {'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'} RideStatus
 */

/**
 * @typedef {Object} RidePreferencesDto
 * @property {boolean} instantBook - Allow instant booking without manual approval
 * @property {boolean} smokingAllowed - Smoking permitted
 * @property {boolean} petsAllowed - Pets permitted
 * @property {'SMALL' | 'MEDIUM' | 'LARGE'} luggageSize - Allowed luggage capacity
 */

/**
 * @typedef {Object} RideDto
 * @property {string} id - Ride ID
 * @property {string} origin - Departure city/area
 * @property {string} destination - Arrival city/area
 * @property {string} [pickupPoint] - Specific pickup address/landmark
 * @property {string} [dropoffPoint] - Specific dropoff address/landmark
 * @property {string} departureTime - ISO 8601 datetime string
 * @property {string} [arrivalTime] - Estimated ISO 8601 datetime string
 * @property {number} [durationMinutes] - Estimated duration in minutes
 * @property {number} [distanceMiles] - Estimated route distance
 * @property {number} availableSeats - Remaining available seats
 * @property {number} totalSeats - Initial offered seats
 * @property {number} pricePerSeat - Price per seat
 * @property {string} [routeNotes] - Optional highway or stop details
 * @property {string} [vehicleType] - Vehicle category/type
 * @property {number} [seatsAvailable] - Remaining available seats (alias of availableSeats)
 * @property {RideStatus} status - Current ride status
 * @property {RidePreferencesDto} [preferences] - Ride amenities & rules
 * @property {UserDto} driver - Driver summary
 * @property {VehicleDto} [vehicle] - Vehicle details for this ride
 * @property {BookingDto[]} [bookings] - Passenger booking requests (visible to driver)
 */

/**
 * @typedef {Object} CreateRideRequestDto
 * @property {string} origin
 * @property {string} destination
 * @property {string} [pickupPoint]
 * @property {string} [dropoffPoint]
 * @property {string} departureTime
 * @property {string} [arrivalTime]
 * @property {number} availableSeats
 * @property {number} pricePerSeat
 * @property {string} [routeNotes]
 * @property {string} [vehicleType]
 * @property {boolean} instantBook
 * @property {boolean} smokingAllowed
 * @property {boolean} petsAllowed
 * @property {'SMALL' | 'MEDIUM' | 'LARGE'} luggageSize
 * @property {string} [vehicleId]
 */

/**
 * @typedef {'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'} BookingStatus
 */

/**
 * @typedef {Object} BookingDto
 * @property {string} id - Booking ID
 * @property {string} rideId - Associated ride ID
 * @property {RideDto} [ride] - Associated ride details
 * @property {UserDto} [passenger] - Passenger profile
 * @property {number} seatsBooked - Number of seats reserved
 * @property {number} totalPrice - Calculated total price
 * @property {string} [notes] - Passenger pickup note
 * @property {string} [paymentMethod] - Payment method identifier
 * @property {BookingStatus} status - Booking status
 * @property {boolean} [hasReviewed] - Whether passenger has already reviewed driver
 * @property {string} createdAt - ISO timestamp
 */

/**
 * @typedef {Object} CreateBookingRequestDto
 * @property {string} rideId
 * @property {number} seats
 * @property {string} [notes]
 * @property {string} [paymentMethod]
 */

/**
 * @typedef {Object} ReviewDto
 * @property {string} id - Review ID
 * @property {string} rideId - Associated ride ID
 * @property {string} [bookingId] - Associated booking ID
 * @property {string} targetUserId - User being reviewed
 * @property {UserDto} author - Reviewer details
 * @property {number} rating - Integer 1 to 5
 * @property {string} comment - Review text
 * @property {string} createdAt - ISO timestamp
 */

/**
 * @typedef {Object} CreateReviewRequestDto
 * @property {string} rideId
 * @property {string} targetUserId
 * @property {number} rating
 * @property {string} comment
 */

/**
 * @typedef {Object} SpringValidationErrorDto
 * @property {string} message - General error summary
 * @property {number} [status] - HTTP status code
 * @property {Object.<string, string>} [errors] - Map of field name to validation message
 */

export {};
