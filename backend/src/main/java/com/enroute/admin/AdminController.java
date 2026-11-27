package com.enroute.admin;

import com.enroute.admin.dto.AdminReviewDto;
import com.enroute.admin.dto.AdminUserDto;
import com.enroute.admin.dto.AdminUserUpdateRequest;
import com.enroute.admin.dto.AdminVehicleDto;
import com.enroute.admin.dto.AnalyticsDto;
import com.enroute.admin.dto.AuditLogDto;
import com.enroute.admin.dto.CancellationDto;
import com.enroute.admin.dto.CompensationDto;
import com.enroute.admin.dto.CompensationStatusRequest;
import com.enroute.admin.dto.DisputeResolutionRequest;
import com.enroute.admin.dto.PricingConfigDto;
import com.enroute.admin.dto.ReviewModerationRequest;
import com.enroute.admin.dto.RideCancelRequest;
import com.enroute.admin.dto.SuspendDriverRequest;
import com.enroute.admin.dto.SystemStatusDto;
import com.enroute.admin.dto.VehicleVerificationRequest;
import com.enroute.booking.dto.BookingDto;
import com.enroute.common.domain.Enums.BookingStatus;
import com.enroute.common.domain.Enums.ModerationStatus;
import com.enroute.common.domain.Enums.RideStatus;
import com.enroute.common.domain.Enums.UserRole;
import com.enroute.common.domain.Enums.VerificationStatus;
import com.enroute.ride.dto.RideDto;
import com.enroute.safety.dto.SafetyEventDto;
import com.enroute.security.SecurityUtils;
import com.enroute.verification.dto.DriverProfileDto;
import com.enroute.verification.dto.VerificationDecisionRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Administrative + analytics APIs. The class-level {@code @PreAuthorize} guarantees every
 * endpoint requires an ADMIN role, per the platform spec.
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin", description = "Administrative management, moderation and analytics")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/analytics")
    @Operation(summary = "Platform-wide analytics snapshot")
    public AnalyticsDto analytics() {
        return adminService.analytics();
    }

    // --------------------------------------------------------------------- users

    @GetMapping("/users")
    @Operation(summary = "List / search user accounts")
    public Page<AdminUserDto> listUsers(@RequestParam(required = false) UserRole role,
                                        @RequestParam(name = "q", required = false) String query,
                                        Pageable pageable) {
        return adminService.listUsers(role, query, pageable);
    }

    @GetMapping("/users/{userId}")
    @Operation(summary = "Get a single user account")
    public AdminUserDto getUser(@PathVariable UUID userId) {
        return adminService.getUser(userId);
    }

    @PutMapping("/users/{userId}")
    @Operation(summary = "Update a user's role or active status")
    public AdminUserDto updateUser(@PathVariable UUID userId,
                                   @Valid @RequestBody AdminUserUpdateRequest request) {
        return adminService.updateUser(SecurityUtils.requireUserId(), userId, request);
    }

    // ------------------------------------------------------------- verifications

    @GetMapping("/verifications")
    @Operation(summary = "List driver verification profiles by status")
    public Page<DriverProfileDto> listVerifications(@RequestParam(required = false) VerificationStatus status,
                                                    Pageable pageable) {
        return adminService.listVerifications(status, pageable);
    }

    @PostMapping("/verifications/{driverId}/decision")
    @Operation(summary = "Approve or reject a driver's verification")
    public DriverProfileDto decideVerification(@PathVariable UUID driverId,
                                               @Valid @RequestBody VerificationDecisionRequest request) {
        return adminService.decideVerification(SecurityUtils.requireUserId(), driverId, request);
    }

    @PostMapping("/verifications/{driverId}/suspend")
    @Operation(summary = "Suspend a driver's verification")
    public DriverProfileDto suspendDriver(@PathVariable UUID driverId,
                                          @Valid @RequestBody SuspendDriverRequest request) {
        return adminService.suspendDriver(SecurityUtils.requireUserId(), driverId, request.reason());
    }

    // ---------------------------------------------------------------- vehicles

    @GetMapping("/vehicles")
    @Operation(summary = "List registered vehicles, optionally filtered by verification state")
    public Page<AdminVehicleDto> listVehicles(@RequestParam(required = false) Boolean verified,
                                              Pageable pageable) {
        return adminService.listVehicles(verified, pageable);
    }

    @PostMapping("/vehicles/{vehicleId}/verify")
    @Operation(summary = "Verify or un-verify a vehicle")
    public AdminVehicleDto setVehicleVerified(@PathVariable UUID vehicleId,
                                              @Valid @RequestBody VehicleVerificationRequest request) {
        return adminService.setVehicleVerified(SecurityUtils.requireUserId(), vehicleId, request.verified());
    }

    // ------------------------------------------------------------------- rides

    @GetMapping("/rides")
    @Operation(summary = "Monitor rides, optionally filtered by status")
    public Page<RideDto> listRides(@RequestParam(required = false) RideStatus status, Pageable pageable) {
        return adminService.listRides(status, pageable);
    }

    @PostMapping("/rides/{rideId}/cancel")
    @Operation(summary = "Administratively cancel a ride")
    public RideDto cancelRide(@PathVariable UUID rideId,
                              @Valid @RequestBody(required = false) RideCancelRequest request) {
        String reason = request == null ? null : request.reason();
        return adminService.cancelRide(SecurityUtils.requireUserId(), rideId, reason);
    }

    // ---------------------------------------------------------------- bookings

    @GetMapping("/bookings")
    @Operation(summary = "Monitor bookings, optionally filtered by status")
    public Page<BookingDto> listBookings(@RequestParam(required = false) BookingStatus status, Pageable pageable) {
        return adminService.listBookings(status, pageable);
    }

    // ---------------------------------------------------- cancellation disputes

    @GetMapping("/cancellations/disputes")
    @Operation(summary = "List disputed cancellations")
    public List<CancellationDto> listDisputedCancellations() {
        return adminService.listDisputedCancellations();
    }

    @PostMapping("/cancellations/{cancellationId}/resolve")
    @Operation(summary = "Resolve a cancellation dispute")
    public CancellationDto resolveDispute(@PathVariable UUID cancellationId,
                                          @Valid @RequestBody DisputeResolutionRequest request) {
        return adminService.resolveDispute(SecurityUtils.requireUserId(), cancellationId, request);
    }

    // ------------------------------------------------------------ compensation

    @GetMapping("/compensations")
    @Operation(summary = "List recorded compensation rows")
    public Page<CompensationDto> listCompensations(Pageable pageable) {
        return adminService.listCompensations(pageable);
    }

    @PatchMapping("/compensations/{compensationId}")
    @Operation(summary = "Update a compensation row's status")
    public CompensationDto updateCompensationStatus(@PathVariable UUID compensationId,
                                                    @Valid @RequestBody CompensationStatusRequest request) {
        return adminService.updateCompensationStatus(SecurityUtils.requireUserId(), compensationId, request.status());
    }

    // ------------------------------------------------------- review moderation

    @GetMapping("/reviews")
    @Operation(summary = "List review analyses, optionally filtered by moderation status")
    public Page<AdminReviewDto> listReviews(@RequestParam(required = false) ModerationStatus status,
                                            Pageable pageable) {
        return adminService.listReviews(status, pageable);
    }

    @GetMapping("/reviews/flagged")
    @Operation(summary = "List reviews awaiting moderation (flagged / fraud queue)")
    public Page<AdminReviewDto> listFlaggedReviews(Pageable pageable) {
        return adminService.listFlaggedReviews(pageable);
    }

    @PostMapping("/reviews/{reviewId}/moderate")
    @Operation(summary = "Approve or reject a flagged review")
    public AdminReviewDto moderateReview(@PathVariable UUID reviewId,
                                         @Valid @RequestBody ReviewModerationRequest request) {
        return adminService.moderateReview(SecurityUtils.requireUserId(), reviewId, request);
    }

    // --------------------------------------------------------- safety monitoring

    @GetMapping("/safety-events")
    @Operation(summary = "Monitor SOS events and safety reports")
    public Page<SafetyEventDto> listSafetyEvents(Pageable pageable) {
        return adminService.listSafetyEvents(pageable);
    }

    // ---------------------------------------------------------- config / system

    @GetMapping("/pricing")
    @Operation(summary = "Get the currently effective pricing configuration")
    public PricingConfigDto pricingConfig() {
        return adminService.pricingConfig();
    }

    @GetMapping("/system")
    @Operation(summary = "Runtime/JVM status and configured external providers")
    public SystemStatusDto systemStatus() {
        return adminService.systemStatus();
    }

    // ---------------------------------------------------------------- audit logs

    @GetMapping("/audit-logs")
    @Operation(summary = "List administrative and security audit log entries")
    public Page<AuditLogDto> listAuditLogs(Pageable pageable) {
        return adminService.listAuditLogs(pageable);
    }
}
