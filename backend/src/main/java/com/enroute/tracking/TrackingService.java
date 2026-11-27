package com.enroute.tracking;

import com.enroute.booking.BookingRepository;
import com.enroute.common.domain.Enums.BookingStatus;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.common.exception.ApiException;
import com.enroute.common.util.GeoUtils;
import com.enroute.common.util.HashUtils;
import com.enroute.config.AppProperties;
import com.enroute.integration.maps.GeoPoint;
import com.enroute.integration.maps.MapsProvider;
import com.enroute.integration.maps.RouteEstimate;
import com.enroute.ride.Ride;
import com.enroute.ride.RideRepository;
import com.enroute.tracking.dto.LocationDto;
import com.enroute.tracking.dto.LocationUpdateRequest;
import com.enroute.tracking.dto.RideTrackingDto;
import com.enroute.tracking.dto.ShareLinkDto;
import com.enroute.tracking.dto.SharedTrackingDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Driver GPS ingestion, live ride tracking, temporary share links and the offline ETA
 * estimate that backs §17 (GPS tracking and WebSocket).
 *
 * <p>Every mutating entry point performs an ownership check (the caller must be the ride
 * driver or a booked passenger), validates coordinates and timestamps, and is rate
 * limited per ride. Location updates are retained only for the configured retention
 * window and share-link access is revoked as soon as a ride ends.
 */
@Service
public class TrackingService {

    private static final Logger log = LoggerFactory.getLogger(TrackingService.class);

    private static final Set<BookingStatus> ACTIVE_BOOKING = Set.of(
            BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.COMPLETED);

    private final LocationUpdateRepository locationUpdates;
    private final TrackingSessionRepository sessions;
    private final RideRepository rides;
    private final BookingRepository bookings;
    private final MapsProvider mapsProvider;
    private final AppProperties properties;
    private final ObjectProvider<SimpMessagingTemplate> messagingProvider;

    /** Last accepted update instant per ride, used for the ingest rate limit. */
    private final ConcurrentHashMap<UUID, Long> lastUpdateAt = new ConcurrentHashMap<>();

    public TrackingService(LocationUpdateRepository locationUpdates,
                           TrackingSessionRepository sessions,
                           RideRepository rides,
                           BookingRepository bookings,
                           MapsProvider mapsProvider,
                           AppProperties properties,
                           ObjectProvider<SimpMessagingTemplate> messagingProvider) {
        this.locationUpdates = locationUpdates;
        this.sessions = sessions;
        this.rides = rides;
        this.bookings = bookings;
        this.mapsProvider = mapsProvider;
        this.properties = properties;
        this.messagingProvider = messagingProvider;
    }

    // ------------------------------------------------------------------ ingest

    /**
     * Records a driver location update and broadcasts it to subscribers of the ride topic.
     *
     * @throws ApiException 403 when the caller is not the ride driver, 409 when the ride has
     *                      ended, 400 for invalid coordinates/timestamps, 429 when updates
     *                      arrive faster than the configured minimum interval
     */
    @Transactional
    public LocationDto recordDriverLocation(UUID driverId, UUID rideId, LocationUpdateRequest request) {
        Ride ride = requireRide(rideId);
        if (!ride.getDriverId().equals(driverId)) {
            throw ApiException.forbidden("Only the ride driver can publish location updates");
        }
        if (ride.getStatus() == RideStatus.CANCELLED || ride.getStatus() == RideStatus.COMPLETED) {
            throw ApiException.conflict("This ride is no longer active");
        }
        if (!GeoUtils.isValidLatitude(request.lat()) || !GeoUtils.isValidLongitude(request.lng())) {
            throw ApiException.badRequest("Latitude/longitude are outside the valid range");
        }
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        OffsetDateTime recordedAt = validateTimestamp(request.recordedAt(), now);
        enforceRateLimit(rideId, now);

        LocationUpdate update = new LocationUpdate();
        update.setRideId(rideId);
        update.setDriverId(driverId);
        update.setLat(request.lat());
        update.setLng(request.lng());
        update.setRecordedAt(recordedAt);
        locationUpdates.save(update);

        LocationDto dto = toDto(update, now);
        broadcast(rideId, dto);
        return dto;
    }

    private OffsetDateTime validateTimestamp(OffsetDateTime recordedAt, OffsetDateTime now) {
        if (recordedAt == null) {
            return now;
        }
        OffsetDateTime utc = recordedAt.withOffsetSameInstant(ZoneOffset.UTC);
        Duration skew = properties.getTracking().getMaxClockSkew();
        if (utc.isAfter(now.plus(skew)) || utc.isBefore(now.minus(skew))) {
            throw ApiException.badRequest("Location timestamp is outside the acceptable clock skew window");
        }
        return utc;
    }

    private void enforceRateLimit(UUID rideId, OffsetDateTime now) {
        long intervalMillis = properties.getTracking().getMinUpdateInterval().toMillis();
        Long previous = lastUpdateAt.put(rideId, now.toInstant().toEpochMilli());
        if (previous != null && now.toInstant().toEpochMilli() - previous < intervalMillis) {
            throw ApiException.tooMany("Location updates are arriving too frequently");
        }
    }

    private void broadcast(UUID rideId, LocationDto dto) {
        SimpMessagingTemplate messaging = messagingProvider.getIfAvailable();
        if (messaging != null) {
            messaging.convertAndSend("/topic/ride/" + rideId, dto);
        }
    }

    // ------------------------------------------------------------------ lifecycle

    @Transactional
    public RideTrackingDto startRide(UUID driverId, UUID rideId) {
        Ride ride = requireRide(rideId);
        requireDriver(ride, driverId);
        if (ride.getStatus() == RideStatus.CANCELLED || ride.getStatus() == RideStatus.COMPLETED) {
            throw ApiException.conflict("This ride can no longer be started");
        }
        if (ride.getActualStart() == null) {
            ride.setActualStart(OffsetDateTime.now(ZoneOffset.UTC));
        }
        ride.setStatus(RideStatus.IN_PROGRESS);
        rides.save(ride);
        return trackingFor(ride);
    }

    @Transactional
    public RideTrackingDto completeRide(UUID driverId, UUID rideId) {
        Ride ride = requireRide(rideId);
        requireDriver(ride, driverId);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (ride.getActualStart() == null) {
            ride.setActualStart(now);
        }
        ride.setActualEnd(now);
        ride.setStatus(RideStatus.COMPLETED);
        rides.save(ride);
        // Location access is revoked as soon as the ride ends.
        revokeSessionsForRide(rideId);
        return trackingFor(ride);
    }

    // ------------------------------------------------------------------ read

    @Transactional(readOnly = true)
    public RideTrackingDto participantTracking(UUID userId, UUID rideId) {
        Ride ride = requireRide(rideId);
        requireParticipant(userId, ride);
        return trackingFor(ride);
    }

    @Transactional(readOnly = true)
    public SharedTrackingDto sharedView(String token) {
        TrackingSession session = sessions.findByShareTokenHashAndRevokedFalse(HashUtils.sha256Hex(token))
                .orElseThrow(() -> ApiException.notFound("This tracking link is invalid or has been revoked"));
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (session.getExpiresAt() != null && session.getExpiresAt().isBefore(now)) {
            throw ApiException.gone("This tracking link has expired");
        }
        Ride ride = requireRide(session.getRideId());
        if (ride.getStatus() == RideStatus.COMPLETED || ride.getStatus() == RideStatus.CANCELLED) {
            throw ApiException.gone("This ride has ended; live tracking is no longer available");
        }
        LocationUpdate latest = latest(ride.getId());
        Eta eta = eta(ride, latest);
        return new SharedTrackingDto(ride.getId(), ride.getOrigin(), ride.getDestination(),
                ride.getStatus().name(), latest == null ? null : toDto(latest, now),
                eta == null ? null : eta.minutes(), eta == null ? null : eta.basis(),
                latest == null ? null : latest.getRecordedAt());
    }

    // ------------------------------------------------------------------ sharing

    @Transactional
    public ShareLinkDto createShareLink(UUID userId, UUID rideId) {
        Ride ride = requireRide(rideId);
        requireParticipant(userId, ride);
        if (ride.getStatus() == RideStatus.COMPLETED || ride.getStatus() == RideStatus.CANCELLED) {
            throw ApiException.conflict("This ride has ended; a tracking link is no longer useful");
        }
        return newShareLink(rideId);
    }

    /** Creates (or rotates) the temporary share link for a ride. Caller must have authorized the request. */
    @Transactional
    public ShareLinkDto newShareLink(UUID rideId) {
        revokeSessionsForRide(rideId);
        String rawToken = HashUtils.randomToken();
        TrackingSession session = new TrackingSession();
        session.setRideId(rideId);
        session.setShareTokenHash(HashUtils.sha256Hex(rawToken));
        session.setExpiresAt(OffsetDateTime.now(ZoneOffset.UTC).plus(properties.getTracking().getLinkTtl()));
        session.setRevoked(false);
        sessions.save(session);
        String url = properties.getPublicBaseUrl() + "/api/tracking/share/" + rawToken;
        return new ShareLinkDto(rideId, rawToken, url, session.getExpiresAt());
    }

    @Transactional
    public void revokeShare(UUID userId, UUID rideId) {
        Ride ride = requireRide(rideId);
        requireParticipant(userId, ride);
        revokeSessionsForRide(rideId);
    }

    private void revokeSessionsForRide(UUID rideId) {
        List<TrackingSession> active = sessions.findByRideId(rideId).stream()
                .filter(s -> !s.isRevoked())
                .toList();
        for (TrackingSession session : active) {
            session.setRevoked(true);
            sessions.save(session);
        }
    }

    // ------------------------------------------------------------------ maintenance

    /** Deletes location updates older than the configured retention window. */
    @Transactional
    public int purgeExpiredLocations() {
        OffsetDateTime cutoff = OffsetDateTime.now(ZoneOffset.UTC)
                .minusDays(properties.getTracking().getRetentionDays());
        int deleted = (int) locationUpdates.deleteByRecordedAtBefore(cutoff);
        if (deleted > 0) {
            log.info("Purged {} location update(s) older than {}", deleted, cutoff);
        }
        for (TrackingSession session : sessions.findByRevokedFalseAndExpiresAtBefore(OffsetDateTime.now(ZoneOffset.UTC))) {
            session.setRevoked(true);
            sessions.save(session);
        }
        return deleted;
    }

    // ------------------------------------------------------------------ helpers

    private RideTrackingDto trackingFor(Ride ride) {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        LocationUpdate latest = latest(ride.getId());
        boolean sharingActive = sessions.findByRideIdAndRevokedFalse(ride.getId())
                .filter(s -> s.getExpiresAt() == null || s.getExpiresAt().isAfter(now))
                .isPresent();
        Eta eta = eta(ride, latest);
        Statuses statuses = statuses(ride);
        return new RideTrackingDto(
                ride.getId(),
                ride.getStatus().name(),
                statuses.pickup(),
                statuses.dropoff(),
                latest == null ? null : toDto(latest, now),
                eta == null ? null : eta.minutes(),
                eta == null ? null : eta.target(),
                eta == null ? null : eta.basis(),
                latest == null ? null : latest.getRecordedAt(),
                sharingActive);
    }

    private LocationUpdate latest(UUID rideId) {
        return locationUpdates.findFirstByRideIdOrderByRecordedAtDesc(rideId).orElse(null);
    }

    private LocationDto toDto(LocationUpdate update, OffsetDateTime now) {
        boolean stale = update.getRecordedAt().isBefore(now.minus(properties.getTracking().getLocationTtl()));
        return new LocationDto(update.getRideId(), update.getDriverId(),
                update.getLat(), update.getLng(), update.getRecordedAt(), stale);
    }

    private Statuses statuses(Ride ride) {
        if (ride.getStatus() == RideStatus.CANCELLED) {
            return new Statuses("CANCELLED", "CANCELLED");
        }
        if (ride.getStatus() == RideStatus.COMPLETED || ride.getActualEnd() != null) {
            return new Statuses("COMPLETED", "COMPLETED");
        }
        if (ride.getStatus() == RideStatus.IN_PROGRESS || ride.getActualStart() != null) {
            return new Statuses("COMPLETED", "IN_PROGRESS");
        }
        return new Statuses("PENDING", "PENDING");
    }

    /**
     * Offline ETA estimate. Uses the configured routing provider when available; otherwise a
     * great-circle estimate at the configured average speed. Returns {@code null} when the
     * relevant endpoint has no coordinates (never invents a number).
     */
    private Eta eta(Ride ride, LocationUpdate latest) {
        if (latest == null) {
            return null;
        }
        boolean headingToDropoff = ride.getStatus() == RideStatus.IN_PROGRESS;
        Double targetLat = headingToDropoff ? ride.getDestLat() : ride.getOriginLat();
        Double targetLng = headingToDropoff ? ride.getDestLng() : ride.getOriginLng();
        String target = headingToDropoff ? "DROPOFF" : "PICKUP";
        if (targetLat == null || targetLng == null) {
            return null;
        }
        if (mapsProvider.available()) {
            Optional<RouteEstimate> estimate = mapsProvider.route(
                    new GeoPoint(latest.getLat(), latest.getLng()), new GeoPoint(targetLat, targetLng));
            if (estimate.isPresent()) {
                return new Eta((int) Math.round(estimate.get().minutes()), target,
                        "ROUTING_PROVIDER:" + estimate.get().source());
            }
        }
        double miles = GeoUtils.haversineMiles(latest.getLat(), latest.getLng(), targetLat, targetLng);
        double mph = Math.max(properties.getTracking().getAverageMph(), 1.0);
        int minutes = (int) Math.max(1, Math.round(miles / mph * 60));
        return new Eta(minutes, target, "OFFLINE_HAVERSINE_ESTIMATE");
    }

    private Ride requireRide(UUID rideId) {
        return rides.findById(rideId).orElseThrow(() -> ApiException.notFound("Ride not found"));
    }

    private void requireDriver(Ride ride, UUID userId) {
        if (!ride.getDriverId().equals(userId)) {
            throw ApiException.forbidden("You are not the driver of this ride");
        }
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

    private record Eta(int minutes, String target, String basis) {
    }

    private record Statuses(String pickup, String dropoff) {
    }

    /** Exposed for the WebSocket subscription authorizer. */
    public boolean isParticipant(UUID userId, UUID rideId) {
        return rides.findById(rideId)
                .map(ride -> {
                    if (ride.getDriverId().equals(userId)) {
                        return true;
                    }
                    return bookings.existsByRideIdAndPassengerIdAndStatusIn(rideId, userId, ACTIVE_BOOKING);
                })
                .orElse(false);
    }
}
