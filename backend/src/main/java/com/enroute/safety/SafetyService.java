package com.enroute.safety;

import com.enroute.admin.AuditService;
import com.enroute.booking.Booking;
import com.enroute.booking.BookingRepository;
import com.enroute.common.domain.Enums.BookingStatus;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.common.exception.ApiException;
import com.enroute.config.AppProperties;
import com.enroute.notification.Notification;
import com.enroute.notification.NotificationService;
import com.enroute.ride.Ride;
import com.enroute.ride.RideRepository;
import com.enroute.safety.dto.EmergencyContactDto;
import com.enroute.safety.dto.EmergencyContactRequest;
import com.enroute.safety.dto.RecipientStatus;
import com.enroute.safety.dto.SafetyEventDto;
import com.enroute.safety.dto.SafetyReportRequest;
import com.enroute.safety.dto.SosRequest;
import com.enroute.safety.dto.SosResponse;
import com.enroute.tracking.TrackingService;
import com.enroute.tracking.dto.ShareLinkDto;
import com.enroute.user.User;
import com.enroute.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Women's safety & trusted matching workflows (§16): emergency contact management, the
 * SOS workflow, authorized tracking-link generation and safety incident reports.
 *
 * <p>The SOS workflow records the event, identifies the caller's active ride, retrieves
 * their authorized emergency contacts, dispatches real notifications (capturing the true
 * per-recipient delivery status), generates an ephemeral tracking link, notifies
 * administrators where configured, and audits the whole operation.
 */
@Service
public class SafetyService {

    private static final int MAX_CONTACTS = 10;
    private static final String TYPE_SOS = "SOS";
    private static final String TYPE_REPORT = "INCIDENT_REPORT";
    private static final Set<BookingStatus> ACTIVE_BOOKING = Set.of(
            BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.COMPLETED);

    private final SafetyEventRepository events;
    private final EmergencyContactRepository contacts;
    private final RideRepository rides;
    private final BookingRepository bookings;
    private final UserRepository users;
    private final NotificationService notifications;
    private final TrackingService tracking;
    private final AuditService audit;
    private final AppProperties properties;

    public SafetyService(SafetyEventRepository events,
                         EmergencyContactRepository contacts,
                         RideRepository rides,
                         BookingRepository bookings,
                         UserRepository users,
                         NotificationService notifications,
                         TrackingService tracking,
                         AuditService audit,
                         AppProperties properties) {
        this.events = events;
        this.contacts = contacts;
        this.rides = rides;
        this.bookings = bookings;
        this.users = users;
        this.notifications = notifications;
        this.tracking = tracking;
        this.audit = audit;
        this.properties = properties;
    }

    // ------------------------------------------------------------------ emergency contacts

    @Transactional(readOnly = true)
    public List<EmergencyContactDto> listContacts(UUID userId) {
        return contacts.findByUserIdOrderByCreatedAtAsc(userId).stream()
                .map(EmergencyContactDto::from)
                .toList();
    }

    @Transactional
    public EmergencyContactDto addContact(UUID userId, EmergencyContactRequest request) {
        if (contacts.countByUserId(userId) >= MAX_CONTACTS) {
            throw ApiException.badRequest("You can store up to " + MAX_CONTACTS + " emergency contacts");
        }
        EmergencyContact contact = new EmergencyContact();
        contact.setUserId(userId);
        apply(contact, request);
        contacts.save(contact);
        return EmergencyContactDto.from(contact);
    }

    @Transactional
    public EmergencyContactDto updateContact(UUID userId, UUID contactId, EmergencyContactRequest request) {
        EmergencyContact contact = contacts.findById(contactId)
                .orElseThrow(() -> ApiException.notFound("Emergency contact not found"));
        if (!contact.getUserId().equals(userId)) {
            throw ApiException.forbidden("You cannot modify this emergency contact");
        }
        apply(contact, request);
        contacts.save(contact);
        return EmergencyContactDto.from(contact);
    }

    @Transactional
    public void deleteContact(UUID userId, UUID contactId) {
        EmergencyContact contact = contacts.findById(contactId)
                .orElseThrow(() -> ApiException.notFound("Emergency contact not found"));
        if (!contact.getUserId().equals(userId)) {
            throw ApiException.forbidden("You cannot delete this emergency contact");
        }
        contacts.delete(contact);
    }

    private void apply(EmergencyContact contact, EmergencyContactRequest request) {
        contact.setName(request.name().trim());
        contact.setPhone(request.phone().trim());
        contact.setEmail(StringUtils.hasText(request.email()) ? request.email().trim() : null);
        contact.setRelationship(StringUtils.hasText(request.relationship()) ? request.relationship().trim() : null);
    }

    // ------------------------------------------------------------------ SOS

    @Transactional
    public SosResponse triggerSos(UUID userId, SosRequest request) {
        Ride ride = resolveRide(userId, request.rideId());
        List<EmergencyContact> contactList = contacts.findByUserIdOrderByCreatedAtAsc(userId);

        String caller = users.findById(userId).map(User::getFullName).orElse("An Enroute user");
        String rideLine = ride == null
                ? "No active ride is on file."
                : "Ride " + ride.getOrigin() + " → " + ride.getDestination()
                + " (" + ride.getStatus().name() + ").";
        String locationLine = locationLine(request);
        String body = caller + " triggered an SOS on Enroute. " + rideLine + locationLine
                + (StringUtils.hasText(request.message()) ? " Message: " + request.message().trim() : "");

        List<RecipientStatus> statuses = new ArrayList<>();
        for (EmergencyContact contact : contactList) {
            if (StringUtils.hasText(contact.getEmail())) {
                Notification notification = notifications.sendEmail(userId, contact.getEmail(), TYPE_SOS,
                        "Enroute SOS alert", body, sosDedupKey(userId));
                statuses.add(new RecipientStatus(contact.getId(), contact.getName(),
                        NotificationService.CHANNEL_EMAIL, statusOf(notification)));
            }
            if (StringUtils.hasText(contact.getPhone())) {
                Notification notification = notifications.sendSms(userId, TYPE_SOS, body, sosDedupKey(userId));
                statuses.add(new RecipientStatus(contact.getId(), contact.getName(),
                        NotificationService.CHANNEL_SMS, statusOf(notification)));
            }
        }

        String trackingPath = null;
        if (ride != null) {
            ShareLinkDto link = tracking.newShareLink(ride.getId());
            // Stored on the caller's own safety record so the ephemeral link can be re-shared.
            trackingPath = "/api/tracking/share/" + link.token();
        }

        String adminEmail = properties.getAdmin().getEmail();
        if (StringUtils.hasText(adminEmail)) {
            Notification notification = notifications.sendEmail(userId, adminEmail.trim(), "SOS_ADMIN",
                    "Enroute SOS escalation", body, sosDedupKey(userId));
            statuses.add(new RecipientStatus(null, "Administrator", NotificationService.CHANNEL_EMAIL,
                    statusOf(notification)));
        }

        SafetyEvent event = new SafetyEvent();
        event.setUserId(userId);
        event.setRideId(ride == null ? null : ride.getId());
        event.setType(TYPE_SOS);
        event.setNote(noteOf(request));
        event.setTrackingPath(trackingPath);
        event.setNotifyStatus(summarize(statuses, contactList.size()));
        events.save(event);

        audit.record(userId, "SOS_TRIGGERED", "SAFETY_EVENT", event.getId().toString(),
                "ride=" + (ride == null ? "none" : ride.getId()) + " recipients=" + statuses.size());

        return new SosResponse(event.getId(), event.getRideId(), TYPE_SOS, trackingPath,
                statuses, event.getCreatedAt());
    }

    private Ride resolveRide(UUID userId, UUID rideId) {
        if (rideId != null) {
            Ride ride = rides.findById(rideId).orElseThrow(() -> ApiException.notFound("Ride not found"));
            requireParticipant(userId, ride);
            return ride;
        }
        return findActiveRide(userId);
    }

    private Ride findActiveRide(UUID userId) {
        List<Ride> candidates = new ArrayList<>();
        OffsetDateTime cutoff = OffsetDateTime.now(ZoneOffset.UTC).minusHours(2);
        for (Ride ride : rides.findByDriverIdOrderByDepartureTimeDesc(userId)) {
            if (ride.getStatus() == RideStatus.IN_PROGRESS) {
                return ride;
            }
            if (ride.getStatus() == RideStatus.SCHEDULED && ride.getDepartureTime().isAfter(cutoff)) {
                candidates.add(ride);
            }
        }
        for (Booking booking : bookings.findByPassengerIdOrderByCreatedAtDesc(userId)) {
            if (!ACTIVE_BOOKING.contains(booking.getStatus())) {
                continue;
            }
            Ride ride = rides.findById(booking.getRideId()).orElse(null);
            if (ride == null) {
                continue;
            }
            if (ride.getStatus() == RideStatus.IN_PROGRESS) {
                return ride;
            }
            if (ride.getStatus() == RideStatus.SCHEDULED && ride.getDepartureTime().isAfter(cutoff)) {
                candidates.add(ride);
            }
        }
        return candidates.stream().min(Comparator.comparing(Ride::getDepartureTime)).orElse(null);
    }

    private void requireParticipant(UUID userId, Ride ride) {
        if (ride.getDriverId().equals(userId)) {
            return;
        }
        if (bookings.existsByRideIdAndPassengerIdAndStatusIn(ride.getId(), userId, ACTIVE_BOOKING)) {
            return;
        }
        throw ApiException.forbidden("You are not a participant of this ride");
    }

    // ------------------------------------------------------------------ incident reports & history

    @Transactional
    public SafetyEventDto submitReport(UUID userId, SafetyReportRequest request) {
        StringBuilder note = new StringBuilder();
        note.append(request.category().trim()).append(": ").append(request.description().trim());
        if (request.targetUserId() != null) {
            note.append(" [reported user: ").append(request.targetUserId()).append(']');
        }
        SafetyEvent event = new SafetyEvent();
        event.setUserId(userId);
        event.setRideId(request.rideId());
        event.setType(TYPE_REPORT);
        event.setNote(truncate(note.toString(), 1000));
        event.setNotifyStatus("RECORDED");
        events.save(event);

        audit.record(userId, "SAFETY_REPORT", "SAFETY_EVENT", event.getId().toString(),
                "ride=" + request.rideId() + " category=" + request.category());

        String adminEmail = properties.getAdmin().getEmail();
        if (StringUtils.hasText(adminEmail)) {
            notifications.sendEmail(userId, adminEmail.trim(), "SAFETY_REPORT",
                    "Enroute safety report filed", note.toString(),
                    "safety-report:" + event.getId());
        }
        return SafetyEventDto.from(event);
    }

    @Transactional(readOnly = true)
    public List<SafetyEventDto> listMyEvents(UUID userId) {
        return events.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(SafetyEventDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<SafetyEventDto> listAllEvents(Pageable pageable) {
        return events.findAllByOrderByCreatedAtDesc(pageable).map(SafetyEventDto::from);
    }

    // ------------------------------------------------------------------ helpers

    private String statusOf(Notification notification) {
        return notification == null ? "DUPLICATE_SKIPPED" : notification.getStatus().name();
    }

    private String summarize(List<RecipientStatus> statuses, int contactCount) {
        if (contactCount == 0) {
            return "NO_CONTACTS";
        }
        if (statuses.isEmpty()) {
            return "NO_REACHABLE_CHANNEL";
        }
        LinkedHashSet<String> pairs = new LinkedHashSet<>();
        for (RecipientStatus status : statuses) {
            pairs.add(status.channel() + ":" + status.status());
        }
        return truncate(String.join(",", pairs), 40);
    }

    private String locationLine(SosRequest request) {
        if (request.latitude() == null || request.longitude() == null) {
            return "";
        }
        return String.format(" Last known location: %.5f, %.5f.", request.latitude(), request.longitude());
    }

    private String noteOf(SosRequest request) {
        return truncate(StringUtils.hasText(request.message()) ? request.message().trim() : "SOS triggered", 1000);
    }

    private String sosDedupKey(UUID userId) {
        // Each SOS trigger is a distinct emergency, so it must never be de-duplicated away.
        return "sos:" + userId + ":" + UUID.randomUUID();
    }

    private String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }
}
