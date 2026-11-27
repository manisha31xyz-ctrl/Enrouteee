package com.enroute.common.web;

import com.enroute.booking.Booking;
import com.enroute.booking.BookingRepository;
import com.enroute.booking.dto.BookingDto;
import com.enroute.review.Review;
import com.enroute.review.ReviewRepository;
import com.enroute.review.dto.ReviewDto;
import com.enroute.ride.Ride;
import com.enroute.ride.RideRepository;
import com.enroute.ride.dto.RideDto;
import com.enroute.ride.dto.RidePreferencesDto;
import com.enroute.user.User;
import com.enroute.user.UserDto;
import com.enroute.user.UserRepository;
import com.enroute.user.Vehicle;
import com.enroute.user.VehicleDto;
import com.enroute.user.VehicleRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Central assembler converting domain entities into the wire DTOs expected by the
 * frontend. Nesting is guarded by explicit flags so ride↔booking references never
 * recurse infinitely.
 */
@Component
public class ApiMapper {

    private final UserRepository users;
    private final VehicleRepository vehicles;
    private final RideRepository rides;
    private final BookingRepository bookings;
    private final ReviewRepository reviews;

    public ApiMapper(UserRepository users,
                     VehicleRepository vehicles,
                     RideRepository rides,
                     BookingRepository bookings,
                     ReviewRepository reviews) {
        this.users = users;
        this.vehicles = vehicles;
        this.rides = rides;
        this.bookings = bookings;
        this.reviews = reviews;
    }

    public UserDto toUser(User user) {
        if (user == null) {
            return null;
        }
        return UserDto.from(user, vehicles.findFirstByUserIdOrderByCreatedAtAsc(user.getId()).orElse(null));
    }

    public UserDto toUser(UUID userId) {
        if (userId == null) {
            return null;
        }
        return users.findById(userId).map(this::toUser).orElse(null);
    }

    public VehicleDto toVehicle(Vehicle vehicle) {
        return VehicleDto.from(vehicle);
    }

    public VehicleDto toVehicle(UUID vehicleId) {
        if (vehicleId == null) {
            return null;
        }
        return vehicles.findById(vehicleId).map(VehicleDto::from).orElse(null);
    }

    public RideDto toRide(Ride ride, boolean withBookings) {
        if (ride == null) {
            return null;
        }
        List<BookingDto> rideBookings = withBookings
                ? bookings.findByRideId(ride.getId()).stream().map(b -> toBooking(b, false, true)).toList()
                : null;
        return new RideDto(
                ride.getId(),
                ride.getOrigin(),
                ride.getDestination(),
                ride.getPickupPoint(),
                ride.getDropoffPoint(),
                ride.getDepartureTime(),
                ride.getArrivalTime(),
                ride.getDurationMinutes(),
                ride.getDistanceMiles(),
                ride.getAvailableSeats(),
                ride.getTotalSeats(),
                ride.getPricePerSeat(),
                ride.getRouteNotes(),
                ride.getVehicleType(),
                ride.getAvailableSeats(),
                ride.getStatus().name(),
                new RidePreferencesDto(ride.isInstantBook(), ride.isSmokingAllowed(), ride.isPetsAllowed(),
                        ride.getLuggageSize(), ride.isWomenOnly()),
                toUser(ride.getDriverId()),
                toVehicle(ride.getVehicleId()),
                rideBookings);
    }

    public BookingDto toBooking(Booking booking, boolean withRide, boolean withPassenger) {
        if (booking == null) {
            return null;
        }
        RideDto rideDto = null;
        UUID driverId = null;
        if (withRide) {
            Ride ride = rides.findById(booking.getRideId()).orElse(null);
            if (ride != null) {
                driverId = ride.getDriverId();
                rideDto = toRide(ride, false);
            }
        }
        boolean hasReviewed = driverId != null && reviews.existsByAuthorIdAndRideIdAndTargetUserId(
                booking.getPassengerId(), booking.getRideId(), driverId);
        return new BookingDto(
                booking.getId(),
                booking.getRideId(),
                rideDto,
                withPassenger ? toUser(booking.getPassengerId()) : null,
                booking.getSeatsBooked(),
                booking.getTotalPrice(),
                booking.getNotes(),
                booking.getPaymentMethod(),
                booking.getStatus().name(),
                hasReviewed,
                booking.getCreatedAt());
    }

    public ReviewDto toReview(Review review) {
        if (review == null) {
            return null;
        }
        return new ReviewDto(
                review.getId(),
                review.getRideId(),
                review.getBookingId(),
                review.getTargetUserId(),
                toUser(review.getAuthorId()),
                review.getRating(),
                review.getComment(),
                review.getVisibility().name(),
                review.getCreatedAt());
    }
}
