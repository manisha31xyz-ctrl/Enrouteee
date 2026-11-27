package com.enroute.ride;

import com.enroute.booking.Booking;
import com.enroute.booking.BookingRepository;
import com.enroute.common.domain.Enums.BookingStatus;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.common.exception.ApiException;
import com.enroute.common.web.ApiMapper;
import com.enroute.config.AppProperties;
import com.enroute.notification.NotificationService;
import com.enroute.ride.dto.CreateRideRequest;
import com.enroute.ride.dto.PopularRouteDto;
import com.enroute.ride.dto.RideDto;
import com.enroute.user.User;
import com.enroute.user.UserRepository;
import com.enroute.user.Vehicle;
import com.enroute.user.VehicleRepository;
import com.enroute.verification.VerificationService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class RideService {

    private final RideRepository rides;
    private final UserRepository users;
    private final VehicleRepository vehicles;
    private final BookingRepository bookings;
    private final NotificationService notifications;
    private final ApiMapper mapper;
    private final AppProperties properties;
    private final VerificationService verificationService;

    public RideService(RideRepository rides,
                       UserRepository users,
                       VehicleRepository vehicles,
                       BookingRepository bookings,
                       NotificationService notifications,
                       ApiMapper mapper,
                       AppProperties properties,
                       VerificationService verificationService) {
        this.rides = rides;
        this.users = users;
        this.vehicles = vehicles;
        this.bookings = bookings;
        this.notifications = notifications;
        this.mapper = mapper;
        this.properties = properties;
        this.verificationService = verificationService;
    }

    @Transactional
    public RideDto create(UUID driverId, CreateRideRequest request) {
        User driver = users.findById(driverId).orElseThrow(() -> ApiException.notFound("User not found"));
        if (properties.getVerification().isRequired() && !verificationService.isVerified(driverId)) {
            throw ApiException.forbidden("Your driver account must be verified before you can publish rides");
        }
        Ride ride = new Ride();
        ride.setDriverId(driverId);
        ride.setOrigin(request.origin().trim());
        ride.setDestination(request.destination().trim());
        ride.setPickupPoint(trimToNull(request.pickupPoint()));
        ride.setDropoffPoint(trimToNull(request.dropoffPoint()));
        ride.setDepartureTime(request.departureTime());
        ride.setArrivalTime(request.arrivalTime());
        ride.setPricePerSeat(request.pricePerSeat());
        ride.setRouteNotes(trimToNull(request.routeNotes()));
        ride.setTotalSeats(request.availableSeats());
        ride.setAvailableSeats(request.availableSeats());
        ride.setInstantBook(request.instantBook());
        ride.setSmokingAllowed(request.smokingAllowed());
        ride.setPetsAllowed(request.petsAllowed());
        ride.setWomenOnly(request.womenOnly());
        ride.setLuggageSize(request.luggageSize());
        ride.setOriginLat(request.originLat());
        ride.setOriginLng(request.originLng());
        ride.setDestLat(request.destLat());
        ride.setDestLng(request.destLng());
        ride.setStatus(RideStatus.SCHEDULED);

        Vehicle vehicle = resolveVehicle(driverId, request.vehicleId());
        if (vehicle != null) {
            ride.setVehicleId(vehicle.getId());
            ride.setVehicleType(StringUtils.hasText(request.vehicleType())
                    ? request.vehicleType()
                    : vehicle.getVehicleType());
        } else {
            ride.setVehicleType(trimToNull(request.vehicleType()));
        }
        rides.save(ride);
        return mapper.toRide(ride, false);
    }

    @Transactional
    public RideDto update(UUID driverId, UUID rideId, CreateRideRequest request) {
        Ride ride = requireRide(rideId);
        requireOwner(ride, driverId);
        if (ride.getStatus() != RideStatus.SCHEDULED) {
            throw ApiException.conflict("Only scheduled rides can be edited");
        }
        int bookedSeats = bookings.sumActiveSeats(rideId);
        if (request.availableSeats() < bookedSeats) {
            throw ApiException.badRequest("Cannot offer fewer seats than the " + bookedSeats + " already booked");
        }
        ride.setOrigin(request.origin().trim());
        ride.setDestination(request.destination().trim());
        ride.setPickupPoint(trimToNull(request.pickupPoint()));
        ride.setDropoffPoint(trimToNull(request.dropoffPoint()));
        ride.setDepartureTime(request.departureTime());
        ride.setArrivalTime(request.arrivalTime());
        ride.setPricePerSeat(request.pricePerSeat());
        ride.setRouteNotes(trimToNull(request.routeNotes()));
        ride.setAvailableSeats(request.availableSeats());
        ride.setTotalSeats(bookedSeats + request.availableSeats());
        ride.setInstantBook(request.instantBook());
        ride.setSmokingAllowed(request.smokingAllowed());
        ride.setPetsAllowed(request.petsAllowed());
        ride.setWomenOnly(request.womenOnly());
        ride.setLuggageSize(request.luggageSize());
        if (StringUtils.hasText(request.vehicleType())) {
            ride.setVehicleType(request.vehicleType());
        }
        if (request.vehicleId() != null) {
            Vehicle vehicle = resolveVehicle(driverId, request.vehicleId());
            if (vehicle != null) {
                ride.setVehicleId(vehicle.getId());
            }
        }
        rides.save(ride);
        return mapper.toRide(ride, false);
    }

    @Transactional
    public void delete(UUID driverId, UUID rideId) {
        Ride ride = requireRide(rideId);
        requireOwner(ride, driverId);
        ride.setStatus(RideStatus.CANCELLED);
        rides.save(ride);

        List<Booking> affected = bookings.findByRideId(rideId);
        for (Booking booking : affected) {
            if (booking.getStatus() == BookingStatus.PENDING || booking.getStatus() == BookingStatus.CONFIRMED) {
                booking.setStatus(BookingStatus.CANCELLED);
                bookings.save(booking);
                User passenger = users.findById(booking.getPassengerId()).orElse(null);
                if (passenger != null) {
                    notifications.sendEmail(passenger.getId(), passenger.getEmail(),
                            "RIDE_CANCELLED",
                            "Your carpool ride was cancelled",
                            "The ride from " + ride.getOrigin() + " to " + ride.getDestination()
                                    + " was cancelled by the driver. Any seats you reserved have been released.",
                            "ride-cancelled:" + rideId + ":" + booking.getId());
                }
            }
        }
    }

    @Transactional(readOnly = true)
    public RideDto get(UUID rideId) {
        return mapper.toRide(requireRide(rideId), false);
    }

    @Transactional(readOnly = true)
    public List<RideDto> getMyRides(UUID driverId) {
        return rides.findByDriverIdOrderByDepartureTimeDesc(driverId).stream()
                .map(ride -> mapper.toRide(ride, true))
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<RideDto> search(String from, String to, LocalDate date, Integer seats,
                                Boolean instantBook, BigDecimal maxPrice, String sort, int page, int size,
                                UUID viewerId) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), parseSort(sort));
        boolean includeWomenOnly = viewerId != null
                && users.findById(viewerId).map(User::isFemale).orElse(false);
        return rides.findAll(
                        RideSpecifications.search(from, to, date, seats, instantBook, maxPrice, includeWomenOnly),
                        pageable)
                .map(ride -> mapper.toRide(ride, false));
    }

    @Transactional(readOnly = true)
    public List<PopularRouteDto> getPopularRoutes() {
        return rides.findPopularRoutes(PageRequest.of(0, 6)).stream()
                .map(row -> new PopularRouteDto(
                        (String) row[0],
                        (String) row[1],
                        (BigDecimal) row[2],
                        ((Number) row[3]).longValue()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<String> getCities() {
        Set<String> cities = new LinkedHashSet<>();
        cities.addAll(rides.findDistinctOrigins());
        cities.addAll(rides.findDistinctDestinations());
        return cities.stream().filter(StringUtils::hasText).sorted().toList();
    }

    @Transactional(readOnly = true)
    public List<String> getVehicleTypes() {
        return rides.findDistinctVehicleTypes();
    }

    private Ride requireRide(UUID rideId) {
        return rides.findById(rideId).orElseThrow(() -> ApiException.notFound("Ride not found"));
    }

    private void requireOwner(Ride ride, UUID driverId) {
        if (!ride.getDriverId().equals(driverId)) {
            throw ApiException.forbidden("You are not the owner of this ride");
        }
    }

    private Vehicle resolveVehicle(UUID driverId, UUID vehicleId) {
        if (vehicleId != null) {
            Vehicle vehicle = vehicles.findById(vehicleId).orElse(null);
            if (vehicle != null && vehicle.getUserId().equals(driverId)) {
                return vehicle;
            }
        }
        return vehicles.findFirstByUserIdOrderByCreatedAtAsc(driverId).orElse(null);
    }

    private Sort parseSort(String sort) {
        if (!StringUtils.hasText(sort)) {
            return Sort.by(Sort.Direction.ASC, "departureTime");
        }
        String[] parts = sort.split(",");
        String property = switch (parts[0].trim()) {
            case "price", "pricePerSeat" -> "pricePerSeat";
            case "departureTime", "date" -> "departureTime";
            case "createdAt" -> "createdAt";
            default -> "departureTime";
        };
        Sort.Direction direction = parts.length > 1 && parts[1].trim().equalsIgnoreCase("desc")
                ? Sort.Direction.DESC : Sort.Direction.ASC;
        return Sort.by(direction, property);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
