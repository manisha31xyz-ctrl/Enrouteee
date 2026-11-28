/**
 * @fileoverview JSDoc type definitions mirroring the Enroute Spring Boot DTOs.
 * These reflect the EXACT backend contracts (field names, nesting). Keep in sync
 * with the backend records under `com.enroute.*.dto`.
 */

/**
 * @typedef {'PASSENGER' | 'DRIVER' | 'BOTH' | 'ADMIN'} UserRole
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
 * @property {string} [vehicleType] - Vehicle category/type
 * @property {boolean} [verified] - Admin verification status
 */

/**
 * @typedef {Object} UserDto
 * @property {string} id - User ID
 * @property {string} fullName - Full name
 * @property {string} email - Email address
 * @property {string} [phone] - Contact phone number
 * @property {string} [bio] - Short user bio
 * @property {string} [avatarUrl] - Profile photo URL
 * @property {string} [gender] - Self-declared gender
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
 * @property {string} [refreshToken] - Rotating refresh token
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
 * @typedef {'SMALL' | 'MEDIUM' | 'LARGE'} LuggageSize
 */

/**
 * @typedef {Object} RidePreferencesDto
 * @property {boolean} instantBook - Allow instant booking without manual approval
 * @property {boolean} smokingAllowed - Smoking permitted
 * @property {boolean} petsAllowed - Pets permitted
 * @property {LuggageSize} luggageSize - Allowed luggage capacity
 * @property {boolean} womenOnly - Women-only ride preference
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
 * @property {number} seatsAvailable - Alias of availableSeats (same value)
 * @property {number} pricePerSeat - Price per seat
 * @property {string} [routeNotes] - Optional highway or stop details
 * @property {string} [vehicleType] - Vehicle category/type
 * @property {RideStatus} status - Current ride status
 * @property {RidePreferencesDto} [preferences] - Ride amenities & rules
 * @property {UserDto} [driver] - Driver summary
 * @property {VehicleDto} [vehicle] - Vehicle details for this ride
 * @property {BookingDto[]} [bookings] - Passenger booking requests (visible to driver)
 */

/**
 * Create/update ride request. NOTE: `womenOnly` is a TOP-LEVEL field on the request,
 * but the response returns it nested inside `preferences`.
 * Optional GPS coordinates improve route + pricing accuracy.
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
 * @property {boolean} womenOnly
 * @property {LuggageSize} luggageSize
 * @property {string} [vehicleId]
 * @property {number} [originLat]
 * @property {number} [originLng]
 * @property {number} [destLat]
 * @property {number} [destLng]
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
 * @typedef {'PUBLIC' | 'HIDDEN_PENDING' | 'HIDDEN'} ReviewVisibility
 */

/**
 * Public review DTO. Fraud/model scores and moderation internals are NOT exposed here —
 * only the derived `visibility` flag. Admin moderation lives in AdminReviewDto.
 * @typedef {Object} ReviewDto
 * @property {string} id - Review ID
 * @property {string} rideId - Associated ride ID
 * @property {string} [bookingId] - Associated booking ID
 * @property {string} targetUserId - User being reviewed
 * @property {UserDto} [author] - Reviewer details
 * @property {number} rating - Integer 1 to 5
 * @property {string} comment - Review text
 * @property {ReviewVisibility} [visibility] - Derived moderation/verification state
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
 * @typedef {'INSUFFICIENT_HISTORY' | 'LOW' | 'MEDIUM' | 'HIGH'} ReliabilityCategory
 */

/**
 * Driver reliability assessment. `factors` is a list of human-readable strings.
 * @typedef {Object} ReliabilityDto
 * @property {string} driverId
 * @property {number} score
 * @property {ReliabilityCategory} category
 * @property {number} sampleSize
 * @property {string[]} factors
 * @property {string} method
 * @property {string} explanation
 */

/**
 * @typedef {Object} PriceEstimateDto
 * @property {number} basePrice
 * @property {number} demandAdjust
 * @property {number} routeAdjust
 * @property {number} finalPrice
 * @property {string} currency
 * @property {string} explanation
 * @property {string} dataQuality
 */

/**
 * @typedef {Object} RouteLegDto
 * @property {string} rideId
 * @property {string} [driverId]
 * @property {string} origin
 * @property {string} destination
 * @property {string} [departureTime]
 * @property {string} [arrivalTime]
 * @property {number} [durationMinutes]
 * @property {number} [distanceMiles]
 * @property {number} [price]
 * @property {number} [reliabilityScore]
 * @property {ReliabilityCategory} [reliabilityCategory]
 * @property {string} [trafficSource]
 * @property {number} [feedbackRating]
 */

/**
 * @typedef {Object} RouteOptionDto
 * @property {RouteLegDto[]} legs
 * @property {number} totalDistanceMiles
 * @property {number} totalDurationMinutes
 * @property {number} totalPrice
 * @property {number} score
 * @property {string} [scoreBreakdown]
 * @property {boolean} recommended
 * @property {string} [trafficLevel]
 * @property {string} [trafficInfo]
 * @property {string} [algorithm]
 */

/**
 * @typedef {'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'} VerificationStatus
 */

/**
 * @typedef {Object} DriverProfileDto
 * @property {string} userId
 * @property {string} [licenseNumber]
 * @property {string} [licenseExpiry]
 * @property {VerificationStatus} verificationStatus
 * @property {boolean} trusted
 * @property {string} [rejectionReason]
 */

/**
 * @typedef {Object} SpringValidationErrorDto
 * @property {string} message - General error summary
 * @property {number} [status] - HTTP status code
 * @property {Object.<string, string>} [errors] - Map of field name to validation message
 */

export {};
