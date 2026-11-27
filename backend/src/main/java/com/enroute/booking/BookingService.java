package com.enroute.booking;

import com.enroute.booking.dto.BookingDto;
import com.enroute.booking.dto.CreateBookingRequest;
import com.enroute.cancellation.CancellationService;
import com.enroute.cancellation.Payment;
import com.enroute.cancellation.PaymentRepository;
import com.enroute.common.domain.Enums.BookingStatus;
import com.enroute.common.domain.Enums.PaymentStatus;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.common.exception.ApiException;
import com.enroute.common.web.ApiMapper;
import com.enroute.config.AppProperties;
import com.enroute.notification.NotificationService;
import com.enroute.ride.Ride;
import com.enroute.ride.RideRepository;
import com.enroute.user.User;
import com.enroute.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class BookingService {

    private static final Set<BookingStatus> ACTIVE = Set.of(
            BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.COMPLETED);

    private final BookingRepository bookings;
    private final RideRepository rides;
    private final UserRepository users;
    private final PaymentRepository payments;
    private final CancellationService cancellationService;
    private final NotificationService notifications;
    private final ApiMapper mapper;
    private final AppProperties properties;

    public BookingService(BookingRepository bookings,
                          RideRepository rides,
                          UserRepository users,
                          PaymentRepository payments,
                          CancellationService cancellationService,
                          NotificationService notifications,
                          ApiMapper mapper,
                          AppProperties properties) {
        this.bookings = bookings;
        this.rides = rides;
        this.users = users;
        this.payments = payments;
        this.cancellationService = cancellationService;
        this.notifications = notifications;
        this.mapper = mapper;
        this.properties = properties;
    }

    @Transactional
    public BookingDto create(UUID passengerId, CreateBookingRequest request) {
        User passenger = requireUser(passengerId);
        Ride ride = requireRide(request.rideId());
        if (ride.getDriverId().equals(passengerId)) {
            throw ApiException.badRequest("You cannot book your own ride");
        }
        if (ride.isWomenOnly() && !passenger.isFemale()) {
            throw ApiException.forbidden("This ride is reserved for women-only matching");
        }
        if (ride.getStatus() != RideStatus.SCHEDULED) {
            throw ApiException.conflict("This ride is no longer open for booking");
        }
        if (ride.getDepartureTime().isBefore(OffsetDateTime.now(ZoneOffset.UTC))) {
            throw ApiException.badRequest("This ride has already departed");
        }
        if (request.seats() > ride.getAvailableSeats()) {
            throw ApiException.conflict("Only " + ride.getAvailableSeats() + " seat(s) remain on this ride");
        }
        if (bookings.existsByRideIdAndPassengerIdAndStatusIn(request.rideId(), passengerId, ACTIVE)) {
            throw ApiException.conflict("You already have an active booking on this ride");
        }

        Booking booking = new Booking();
        booking.setRideId(ride.getId());
        booking.setPassengerId(passengerId);
        booking.setSeatsBooked(request.seats());
        booking.setTotalPrice(ride.getPricePerSeat().multiply(BigDecimal.valueOf(request.seats())));
        booking.setNotes(request.notes());
        booking.setPaymentMethod(request.paymentMethod());
        boolean instant = ride.isInstantBook();
        booking.setStatus(instant ? BookingStatus.CONFIRMED : BookingStatus.PENDING);
        if (instant) {
            deductSeats(ride, request.seats());
        }
        bookings.save(booking);

        recordPaymentIntent(booking, instant);

        User driver = users.findById(ride.getDriverId()).orElse(null);
        if (driver != null) {
            notifications.sendEmail(driver.getId(), driver.getEmail(),
                    instant ? "BOOKING_CREATED" : "BOOKING_REQUESTED",
                    instant ? "New booking confirmed" : "New booking request",
                    passenger.getFullName() + " reserved " + request.seats() + " seat(s) on your ride "
                            + ride.getOrigin() + " → " + ride.getDestination() + ".",
                    "booking-created:" + booking.getId());
        }
        return mapper.toBooking(booking, true, false);
    }

    @Transactional(readOnly = true)
    public List<BookingDto> getMyBookings(UUID passengerId) {
        return bookings.findByPassengerIdOrderByCreatedAtDesc(passengerId).stream()
                .map(booking -> mapper.toBooking(booking, true, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public BookingDto get(UUID userId, UUID bookingId) {
        Booking booking = requireBooking(bookingId);
        Ride ride = requireRide(booking.getRideId());
        if (!booking.getPassengerId().equals(userId) && !ride.getDriverId().equals(userId)) {
            throw ApiException.forbidden("You are not part of this booking");
        }
        return mapper.toBooking(booking, true, true);
    }

    @Transactional
    public BookingDto cancel(UUID passengerId, UUID bookingId) {
        Booking booking = requireBooking(bookingId);
        if (!booking.getPassengerId().equals(passengerId)) {
            throw ApiException.forbidden("Only the passenger can cancel this booking");
        }
        if (booking.getStatus() != BookingStatus.PENDING && booking.getStatus() != BookingStatus.CONFIRMED) {
            throw ApiException.conflict("This booking can no longer be cancelled");
        }
        Ride ride = requireRide(booking.getRideId());
        boolean heldSeats = booking.getStatus() == BookingStatus.CONFIRMED;
        booking.setStatus(BookingStatus.CANCELLED);
        bookings.save(booking);
        if (heldSeats) {
            restoreSeats(ride, booking.getSeatsBooked());
        }
        cancellationService.passengerCancelled(booking, ride, passengerId, "Passenger cancelled booking");

        User driver = users.findById(ride.getDriverId()).orElse(null);
        User passenger = users.findById(passengerId).orElse(null);
        if (driver != null) {
            notifications.sendEmail(driver.getId(), driver.getEmail(),
                    "BOOKING_CANCELLED",
                    "A passenger cancelled their booking",
                    (passenger != null ? passenger.getFullName() : "A passenger") + " cancelled "
                            + booking.getSeatsBooked() + " seat(s) on " + ride.getOrigin() + " → " + ride.getDestination() + ".",
                    "booking-cancelled:" + booking.getId());
        }
        return mapper.toBooking(booking, true, true);
    }

    @Transactional
    public BookingDto accept(UUID driverId, UUID bookingId) {
        Booking booking = requireBooking(bookingId);
        Ride ride = requireRide(booking.getRideId());
        if (!ride.getDriverId().equals(driverId)) {
            throw ApiException.forbidden("Only the ride driver can accept bookings");
        }
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw ApiException.conflict("Only pending bookings can be accepted");
        }
        deductSeats(ride, booking.getSeatsBooked());
        booking.setStatus(BookingStatus.CONFIRMED);
        bookings.save(booking);
        notifyPassenger(booking, ride, "BOOKING_ACCEPTED", "Your booking was accepted",
                "Your seat request on " + ride.getOrigin() + " → " + ride.getDestination() + " was accepted.");
        return mapper.toBooking(booking, true, true);
    }

    @Transactional
    public BookingDto reject(UUID driverId, UUID bookingId) {
        Booking booking = requireBooking(bookingId);
        Ride ride = requireRide(booking.getRideId());
        if (!ride.getDriverId().equals(driverId)) {
            throw ApiException.forbidden("Only the ride driver can reject bookings");
        }
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw ApiException.conflict("Only pending bookings can be rejected");
        }
        booking.setStatus(BookingStatus.REJECTED);
        bookings.save(booking);
        notifyPassenger(booking, ride, "BOOKING_REJECTED", "Your booking was declined",
                "Your seat request on " + ride.getOrigin() + " → " + ride.getDestination() + " was declined.");
        return mapper.toBooking(booking, true, true);
    }

    private void deductSeats(Ride ride, int seats) {
        if (seats > ride.getAvailableSeats()) {
            throw ApiException.conflict("Only " + ride.getAvailableSeats() + " seat(s) remain on this ride");
        }
        ride.setAvailableSeats(ride.getAvailableSeats() - seats);
        rides.save(ride);
    }

    private void restoreSeats(Ride ride, int seats) {
        int restored = Math.min(ride.getAvailableSeats() + seats, ride.getTotalSeats());
        ride.setAvailableSeats(restored);
        rides.save(ride);
    }

    private void recordPaymentIntent(Booking booking, boolean confirmed) {
        Payment payment = new Payment();
        payment.setBookingId(booking.getId());
        payment.setAmount(booking.getTotalPrice());
        payment.setMethod(booking.getPaymentMethod());
        payment.setProvider(properties.getPayments().getProvider());
        payment.setStatus(confirmed ? PaymentStatus.RECORDED : PaymentStatus.NOT_COLLECTED);
        payment.setDetail(confirmed
                ? "Amount recorded against the booking ledger; no external gateway is configured."
                : "Awaiting driver acceptance before any amount is recorded.");
        payments.save(payment);
    }

    private void notifyPassenger(Booking booking, Ride ride, String type, String subject, String body) {
        User passenger = users.findById(booking.getPassengerId()).orElse(null);
        if (passenger != null) {
            notifications.sendEmail(passenger.getId(), passenger.getEmail(), type, subject, body,
                    type.toLowerCase() + ":" + booking.getId());
        }
    }

    private Booking requireBooking(UUID bookingId) {
        return bookings.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking not found"));
    }

    private Ride requireRide(UUID rideId) {
        return rides.findById(rideId).orElseThrow(() -> ApiException.notFound("Ride not found"));
    }

    private User requireUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
    }
}
