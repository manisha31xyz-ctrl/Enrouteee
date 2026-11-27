package com.enroute.admin;

import com.enroute.admin.dto.AdminReviewDto;
import com.enroute.admin.dto.AdminUserDto;
import com.enroute.admin.dto.AdminUserUpdateRequest;
import com.enroute.admin.dto.AdminVehicleDto;
import com.enroute.admin.dto.AnalyticsDto;
import com.enroute.admin.dto.AuditLogDto;
import com.enroute.admin.dto.CancellationDto;
import com.enroute.admin.dto.CompensationDto;
import com.enroute.admin.dto.DisputeResolutionRequest;
import com.enroute.admin.dto.PricingConfigDto;
import com.enroute.admin.dto.ReviewModerationRequest;
import com.enroute.admin.dto.SystemStatusDto;
import com.enroute.booking.Booking;
import com.enroute.booking.BookingRepository;
import com.enroute.booking.dto.BookingDto;
import com.enroute.cancellation.Cancellation;
import com.enroute.cancellation.CancellationRepository;
import com.enroute.cancellation.CompensationRecord;
import com.enroute.cancellation.CompensationRecordRepository;
import com.enroute.common.domain.Enums.BookingStatus;
import com.enroute.common.domain.Enums.CompensationStatus;
import com.enroute.common.domain.Enums.FraudLabel;
import com.enroute.common.domain.Enums.ModerationStatus;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.common.domain.Enums.UserRole;
import com.enroute.common.domain.Enums.VerificationStatus;
import com.enroute.common.exception.ApiException;
import com.enroute.common.web.ApiMapper;
import com.enroute.config.AppProperties;
import com.enroute.notification.NotificationService;
import com.enroute.review.Review;
import com.enroute.review.ReviewAnalysis;
import com.enroute.review.ReviewAnalysisRepository;
import com.enroute.review.ReviewRepository;
import com.enroute.review.ReviewService;
import com.enroute.ride.Ride;
import com.enroute.ride.RideRepository;
import com.enroute.ride.dto.RideDto;
import com.enroute.safety.SafetyEventRepository;
import com.enroute.safety.dto.SafetyEventDto;
import com.enroute.user.User;
import com.enroute.user.UserRepository;
import com.enroute.user.Vehicle;
import com.enroute.user.VehicleRepository;
import com.enroute.verification.VerificationService;
import com.enroute.verification.dto.DriverProfileDto;
import com.enroute.verification.dto.VerificationDecisionRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.lang.management.ManagementFactory;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Administrative and analytics operations. Every mutating action writes an audit entry
 * via {@link AuditService}. Access control is enforced at the controller layer with
 * {@code @PreAuthorize("hasRole('ADMIN')")}.
 */
@Service
public class AdminService {

    private static final String SOS_TYPE = "SOS";
    private static final String INCIDENT_TYPE = "INCIDENT_REPORT";

    private final UserRepository users;
    private final RideRepository rides;
    private final BookingRepository bookings;
    private final VehicleRepository vehicles;
    private final CancellationRepository cancellations;
    private final CompensationRecordRepository compensations;
    private final ReviewRepository reviews;
    private final ReviewAnalysisRepository analyses;
    private final SafetyEventRepository safetyEvents;
    private final VerificationService verification;
    private final ReviewService reviewService;
    private final NotificationService notifications;
    private final AuditService audit;
    private final ApiMapper mapper;
    private final AppProperties properties;

    @Value("${spring.mail.host:}")
    private String mailHost;

    public AdminService(UserRepository users,
                        RideRepository rides,
                        BookingRepository bookings,
                        VehicleRepository vehicles,
                        CancellationRepository cancellations,
                        CompensationRecordRepository compensations,
                        ReviewRepository reviews,
                        ReviewAnalysisRepository analyses,
                        SafetyEventRepository safetyEvents,
                        VerificationService verification,
                        ReviewService reviewService,
                        NotificationService notifications,
                        AuditService audit,
                        ApiMapper mapper,
                        AppProperties properties) {
        this.users = users;
        this.rides = rides;
        this.bookings = bookings;
        this.vehicles = vehicles;
        this.cancellations = cancellations;
        this.compensations = compensations;
        this.reviews = reviews;
        this.analyses = analyses;
        this.safetyEvents = safetyEvents;
        this.verification = verification;
        this.reviewService = reviewService;
        this.notifications = notifications;
        this.audit = audit;
        this.mapper = mapper;
        this.properties = properties;
    }

    // ------------------------------------------------------------------ analytics

    @Transactional(readOnly = true)
    public AnalyticsDto analytics() {
        return new AnalyticsDto(
                users.count(),
                users.countByRoleIn(List.of(UserRole.DRIVER, UserRole.BOTH)),
                users.countByRoleIn(List.of(UserRole.PASSENGER, UserRole.BOTH)),
                rides.count(),
                rides.countByStatus(RideStatus.SCHEDULED),
                rides.countByStatus(RideStatus.IN_PROGRESS),
                rides.countByStatus(RideStatus.COMPLETED),
                rides.countByStatus(RideStatus.CANCELLED),
                bookings.count(),
                bookings.countByStatus(BookingStatus.PENDING),
                bookings.countByStatus(BookingStatus.CONFIRMED),
                bookings.countByStatus(BookingStatus.COMPLETED),
                bookings.countByStatus(BookingStatus.CANCELLED),
                nullSafe(bookings.sumConfirmedRevenue()),
                vehicles.count(),
                vehicles.countByVerifiedTrue(),
                verification.countByStatus(VerificationStatus.PENDING),
                verification.countByStatus(VerificationStatus.APPROVED),
                verification.countByStatus(VerificationStatus.REJECTED),
                verification.countByStatus(VerificationStatus.SUSPENDED),
                reviews.count(),
                analyses.countByAdminStatus(ModerationStatus.PENDING),
                analyses.countByLabel(FraudLabel.GENUINE_LIKELY),
                analyses.countByLabel(FraudLabel.SUSPICIOUS),
                analyses.countByLabel(FraudLabel.POTENTIALLY_FRAUDULENT),
                cancellations.countByDisputedTrue(),
                compensations.count(),
                safetyEvents.count(),
                safetyEvents.countByType(SOS_TYPE),
                safetyEvents.countByType(INCIDENT_TYPE),
                OffsetDateTime.now(ZoneOffset.UTC));
    }

    // -------------------------------------------------------------- user management

    @Transactional(readOnly = true)
    public Page<AdminUserDto> listUsers(UserRole role, String query, Pageable pageable) {
        Page<User> page;
        if (StringUtils.hasText(query)) {
            page = users.search(query.trim(), pageable);
        } else if (role != null) {
            page = users.findByRole(role, pageable);
        } else {
            page = users.findAll(pageable);
        }
        return page.map(AdminUserDto::from);
    }

    @Transactional(readOnly = true)
    public AdminUserDto getUser(UUID userId) {
        return AdminUserDto.from(requireUser(userId));
    }

    @Transactional
    public AdminUserDto updateUser(UUID actorId, UUID userId, AdminUserUpdateRequest request) {
        User user = requireUser(userId);
        if (StringUtils.hasText(request.role())) {
            UserRole role;
            try {
                role = UserRole.valueOf(request.role().trim().toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw ApiException.badRequest("Unknown role: " + request.role());
            }
            user.setRole(role);
            user.getRoles().clear();
            user.getRoles().add(role);
        }
        if (request.active() != null) {
            if (!request.active() && user.getId().equals(actorId)) {
                throw ApiException.badRequest("You cannot deactivate your own account");
            }
            user.setActive(request.active());
        }
        users.save(user);
        audit.record(actorId, "USER_UPDATED", "USER", userId.toString(),
                "role=" + user.getRole() + ", active=" + user.isActive());
        return AdminUserDto.from(user);
    }

    // ------------------------------------------------------- driver / vehicle verification

    @Transactional(readOnly = true)
    public Page<DriverProfileDto> listVerifications(VerificationStatus status, Pageable pageable) {
        return verification.listByStatus(status, pageable);
    }

    @Transactional
    public DriverProfileDto decideVerification(UUID actorId, UUID driverId, VerificationDecisionRequest request) {
        return verification.decide(actorId, driverId, Boolean.TRUE.equals(request.approve()), request.note());
    }

    @Transactional
    public DriverProfileDto suspendDriver(UUID actorId, UUID driverId, String reason) {
        return verification.suspend(actorId, driverId, reason);
    }

    @Transactional(readOnly = true)
    public Page<AdminVehicleDto> listVehicles(Boolean verified, Pageable pageable) {
        Page<Vehicle> page = verified == null
                ? vehicles.findAll(pageable)
                : vehicles.findByVerified(verified, pageable);
        return page.map(AdminVehicleDto::from);
    }

    @Transactional
    public AdminVehicleDto setVehicleVerified(UUID actorId, UUID vehicleId, boolean verified) {
        Vehicle vehicle = vehicles.findById(vehicleId)
                .orElseThrow(() -> ApiException.notFound("Vehicle not found"));
        vehicle.setVerified(verified);
        vehicles.save(vehicle);
        audit.record(actorId, verified ? "VEHICLE_VERIFIED" : "VEHICLE_UNVERIFIED",
                "VEHICLE", vehicleId.toString(), null);
        return AdminVehicleDto.from(vehicle);
    }

    // --------------------------------------------------------------- ride monitoring

    @Transactional(readOnly = true)
    public Page<RideDto> listRides(RideStatus status, Pageable pageable) {
        Page<Ride> page = status == null ? rides.findAll(pageable) : rides.findByStatus(status, pageable);
        return page.map(ride -> mapper.toRide(ride, false));
    }

    @Transactional
    public RideDto cancelRide(UUID actorId, UUID rideId, String reason) {
        Ride ride = rides.findById(rideId).orElseThrow(() -> ApiException.notFound("Ride not found"));
        if (ride.getStatus() == RideStatus.CANCELLED || ride.getStatus() == RideStatus.COMPLETED) {
            throw ApiException.conflict("Ride is already " + ride.getStatus().name());
        }
        ride.setStatus(RideStatus.CANCELLED);
        rides.save(ride);
        for (Booking booking : bookings.findByRideId(rideId)) {
            if (booking.getStatus() == BookingStatus.PENDING || booking.getStatus() == BookingStatus.CONFIRMED) {
                booking.setStatus(BookingStatus.CANCELLED);
                bookings.save(booking);
                User passenger = users.findById(booking.getPassengerId()).orElse(null);
                if (passenger != null) {
                    notifications.sendEmail(passenger.getId(), passenger.getEmail(),
                            "RIDE_CANCELLED_BY_ADMIN",
                            "Your carpool ride was cancelled",
                            "The ride from " + ride.getOrigin() + " to " + ride.getDestination()
                                    + " was cancelled by an administrator. Any seats you reserved have been released.",
                            "ride-cancelled-admin:" + rideId + ":" + booking.getId());
                }
            }
        }
        audit.record(actorId, "RIDE_CANCELLED_BY_ADMIN", "RIDE", rideId.toString(), reason);
        return mapper.toRide(ride, false);
    }

    // ------------------------------------------------------------ booking management

    @Transactional(readOnly = true)
    public Page<BookingDto> listBookings(BookingStatus status, Pageable pageable) {
        Page<Booking> page = status == null ? bookings.findAll(pageable) : bookings.findByStatus(status, pageable);
        return page.map(booking -> mapper.toBooking(booking, true, true));
    }

    // ------------------------------------------------------- cancellation disputes

    @Transactional(readOnly = true)
    public List<CancellationDto> listDisputedCancellations() {
        return cancellations.findByDisputedTrueOrderByCreatedAtDesc().stream()
                .map(CancellationDto::from)
                .toList();
    }

    @Transactional
    public CancellationDto resolveDispute(UUID actorId, UUID cancellationId, DisputeResolutionRequest request) {
        Cancellation cancellation = cancellations.findById(cancellationId)
                .orElseThrow(() -> ApiException.notFound("Cancellation not found"));
        cancellation.setDisputed(false);
        cancellations.save(cancellation);
        boolean upheld = Boolean.TRUE.equals(request.upheld());
        if (upheld) {
            audit.record(actorId, "DISPUTE_REJECTED", "CANCELLATION", cancellationId.toString(), request.note());
        } else {
            CompensationRecord review = new CompensationRecord();
            review.setCancellationId(cancellation.getId());
            review.setBeneficiaryId(cancellation.getActorId());
            review.setAmount(BigDecimal.ZERO);
            review.setStatus(CompensationStatus.REVIEW);
            review.setExplanation("Dispute accepted by administrator. Manual compensation review required."
                    + (StringUtils.hasText(request.note()) ? " Note: " + request.note() : ""));
            compensations.save(review);
            audit.record(actorId, "DISPUTE_UPHELD", "CANCELLATION", cancellationId.toString(), request.note());
        }
        return CancellationDto.from(cancellation);
    }

    // ----------------------------------------------------------------- compensation

    @Transactional(readOnly = true)
    public Page<CompensationDto> listCompensations(Pageable pageable) {
        return compensations.findAllByOrderByCreatedAtDesc(pageable).map(CompensationDto::from);
    }

    @Transactional
    public CompensationDto updateCompensationStatus(UUID actorId, UUID compensationId, CompensationStatus status) {
        CompensationRecord record = compensations.findById(compensationId)
                .orElseThrow(() -> ApiException.notFound("Compensation record not found"));
        record.setStatus(status);
        compensations.save(record);
        audit.record(actorId, "COMPENSATION_STATUS_UPDATED", "COMPENSATION", compensationId.toString(),
                "status=" + status);
        return CompensationDto.from(record);
    }

    // ------------------------------------------------------------- review moderation

    @Transactional(readOnly = true)
    public Page<AdminReviewDto> listReviews(ModerationStatus status, Pageable pageable) {
        Page<ReviewAnalysis> page = status == null
                ? analyses.findAll(pageable)
                : analyses.findByAdminStatus(status, pageable);
        return page.map(this::toAdminReview);
    }

    /** The moderation queue: analyses still awaiting a decision. */
    @Transactional(readOnly = true)
    public Page<AdminReviewDto> listFlaggedReviews(Pageable pageable) {
        return analyses.findByAdminStatus(ModerationStatus.PENDING, pageable).map(this::toAdminReview);
    }

    @Transactional
    public AdminReviewDto moderateReview(UUID actorId, UUID reviewId, ReviewModerationRequest request) {
        if (request.decision() == ModerationStatus.PENDING) {
            throw ApiException.badRequest("Decision must be APPROVED or REJECTED");
        }
        Review review = reviews.findById(reviewId).orElseThrow(() -> ApiException.notFound("Review not found"));
        ReviewAnalysis analysis = analyses.findByReviewId(reviewId)
                .orElseThrow(() -> ApiException.notFound("Review analysis not found"));
        analysis.setAdminStatus(request.decision());
        analyses.save(analysis);
        review.setVisibility(request.decision() == ModerationStatus.APPROVED
                ? com.enroute.common.domain.Enums.ReviewVisibility.PUBLIC
                : com.enroute.common.domain.Enums.ReviewVisibility.HIDDEN);
        reviews.save(review);
        reviewService.recalculateRating(review.getTargetUserId());
        audit.record(actorId, "REVIEW_MODERATED", "REVIEW", reviewId.toString(),
                "decision=" + request.decision() + (StringUtils.hasText(request.note()) ? ", note=" + request.note() : ""));
        return AdminReviewDto.from(review, analysis);
    }

    // --------------------------------------------------------------- safety monitoring

    @Transactional(readOnly = true)
    public Page<SafetyEventDto> listSafetyEvents(Pageable pageable) {
        return safetyEvents.findAllByOrderByCreatedAtDesc(pageable).map(SafetyEventDto::from);
    }

    // ------------------------------------------------------------- config / system

    @Transactional(readOnly = true)
    public PricingConfigDto pricingConfig() {
        return PricingConfigDto.from(properties.getPricing());
    }

    @Transactional(readOnly = true)
    public SystemStatusDto systemStatus() {
        Runtime runtime = Runtime.getRuntime();
        long uptimeSeconds = ManagementFactory.getRuntimeMXBean().getUptime() / 1000L;
        Map<String, Boolean> providers = new LinkedHashMap<>();
        providers.put("email", StringUtils.hasText(mailHost));
        providers.put("sms", configured(properties.getSms().getProvider()));
        providers.put("maps", configured(properties.getMaps().getProvider()));
        providers.put("llm", configured(properties.getAi().getProvider()));
        providers.put("payments", configured(properties.getPayments().getProvider()));
        return new SystemStatusDto(
                uptimeSeconds,
                (runtime.totalMemory() - runtime.freeMemory()) / (1024 * 1024),
                runtime.maxMemory() / (1024 * 1024),
                runtime.availableProcessors(),
                System.getProperty("java.version"),
                providers);
    }

    // ----------------------------------------------------------------------- audit

    @Transactional(readOnly = true)
    public Page<AuditLogDto> listAuditLogs(Pageable pageable) {
        return audit.list(pageable).map(AuditLogDto::from);
    }

    // ---------------------------------------------------------------------- helpers

    private AdminReviewDto toAdminReview(ReviewAnalysis analysis) {
        Review review = reviews.findById(analysis.getReviewId())
                .orElseThrow(() -> ApiException.notFound("Review not found for analysis " + analysis.getId()));
        return AdminReviewDto.from(review, analysis);
    }

    private User requireUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
    }

    private static boolean configured(String provider) {
        return StringUtils.hasText(provider) && !"none".equalsIgnoreCase(provider);
    }

    private static BigDecimal nullSafe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
