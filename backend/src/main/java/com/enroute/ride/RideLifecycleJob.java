package com.enroute.ride;

import com.enroute.booking.Booking;
import com.enroute.booking.BookingRepository;
import com.enroute.common.domain.Enums.BookingStatus;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.config.AppProperties;
import com.enroute.notification.NotificationService;
import com.enroute.user.User;
import com.enroute.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;

/**
 * Scheduled automations for the ride lifecycle (§19 Notifications and Automation):
 *
 * <ul>
 *   <li>Auto-completes rides whose departure is older than {@code enroute.rides.auto-complete-hours}
 *       (a ride that was never manually completed is not left dangling forever).</li>
 *   <li>Sends a one-off departure reminder to the driver and confirmed passengers shortly before
 *       departure. Reminders are deduplicated through the notification {@code dedup_key}.</li>
 * </ul>
 *
 * Each pass is independent and failures are logged rather than propagated, so one bad row cannot
 * block the rest of the maintenance run.
 */
@Component
public class RideLifecycleJob {

    private static final Logger log = LoggerFactory.getLogger(RideLifecycleJob.class);

    private final RideRepository rides;
    private final BookingRepository bookings;
    private final UserRepository users;
    private final NotificationService notifications;
    private final AppProperties properties;

    public RideLifecycleJob(RideRepository rides,
                            BookingRepository bookings,
                            UserRepository users,
                            NotificationService notifications,
                            AppProperties properties) {
        this.rides = rides;
        this.bookings = bookings;
        this.users = users;
        this.notifications = notifications;
        this.properties = properties;
    }

    @Scheduled(fixedDelayString = "${enroute.rides.lifecycle-interval:PT15M}",
            initialDelayString = "${enroute.rides.lifecycle-initial-delay:PT1M}")
    @Transactional
    public void run() {
        try {
            autoCompleteStaleRides();
        } catch (RuntimeException ex) {
            log.warn("Ride auto-completion pass failed: {}", ex.getMessage());
        }
        try {
            sendDepartureReminders();
        } catch (RuntimeException ex) {
            log.warn("Ride departure-reminder pass failed: {}", ex.getMessage());
        }
    }

    private void autoCompleteStaleRides() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        OffsetDateTime cutoff = now.minusHours(properties.getRides().getAutoCompleteHours());
        List<Ride> stale = rides.findByStatusInAndDepartureTimeBefore(
                List.of(RideStatus.SCHEDULED, RideStatus.IN_PROGRESS), cutoff);
        for (Ride ride : stale) {
            ride.setStatus(RideStatus.COMPLETED);
            if (ride.getActualEnd() == null) {
                ride.setActualEnd(now);
            }
            rides.save(ride);

            for (Booking booking : bookings.findByRideId(ride.getId())) {
                if (booking.getStatus() == BookingStatus.CONFIRMED) {
                    booking.setStatus(BookingStatus.COMPLETED);
                    bookings.save(booking);
                }
            }

            User driver = users.findById(ride.getDriverId()).orElse(null);
            if (driver != null) {
                notifications.sendEmail(driver.getId(), driver.getEmail(),
                        "RIDE_AUTO_COMPLETED",
                        "Your ride was marked complete",
                        "The ride from " + ride.getOrigin() + " to " + ride.getDestination()
                                + " passed its departure time and was automatically marked complete. "
                                + "You can mark rides complete manually to keep your history accurate.",
                        "ride-auto-complete:" + ride.getId());
            }
        }
        if (!stale.isEmpty()) {
            log.info("Auto-completed {} stale ride(s)", stale.size());
        }
    }

    private void sendDepartureReminders() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        OffsetDateTime windowEnd = now.plus(properties.getRides().getReminderLead());
        List<Ride> upcoming = rides.findByStatusAndDepartureTimeBetween(RideStatus.SCHEDULED, now, windowEnd);
        for (Ride ride : upcoming) {
            String subject = "Your ride departs soon";
            String body = "Your carpool from " + ride.getOrigin() + " to " + ride.getDestination()
                    + " departs at " + ride.getDepartureTime() + ".";

            User driver = users.findById(ride.getDriverId()).orElse(null);
            if (driver != null) {
                notifications.sendEmail(driver.getId(), driver.getEmail(),
                        "RIDE_DEPARTURE_REMINDER", subject, body,
                        "ride-reminder:" + ride.getId() + ":" + driver.getId());
            }
            for (Booking booking : bookings.findByRideId(ride.getId())) {
                if (booking.getStatus() == BookingStatus.CONFIRMED) {
                    User passenger = users.findById(booking.getPassengerId()).orElse(null);
                    if (passenger != null) {
                        notifications.sendEmail(passenger.getId(), passenger.getEmail(),
                                "RIDE_DEPARTURE_REMINDER", subject, body,
                                "ride-reminder:" + ride.getId() + ":" + passenger.getId());
                    }
                }
            }
        }
    }
}
