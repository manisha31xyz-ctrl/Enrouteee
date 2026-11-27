package com.enroute.verification;

import com.enroute.admin.AuditService;
import com.enroute.common.domain.Enums.UserRole;
import com.enroute.common.domain.Enums.VerificationStatus;
import com.enroute.common.exception.ApiException;
import com.enroute.common.storage.StorageService;
import com.enroute.notification.NotificationService;
import com.enroute.user.User;
import com.enroute.user.UserRepository;
import com.enroute.verification.dto.DriverDocumentDto;
import com.enroute.verification.dto.DriverProfileDto;
import com.enroute.verification.dto.DriverProfileRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@Service
public class VerificationService {

    private final DriverProfileRepository profiles;
    private final DriverDocumentRepository documents;
    private final VerificationHistoryRepository history;
    private final UserRepository users;
    private final StorageService storage;
    private final NotificationService notifications;
    private final AuditService audit;

    public VerificationService(DriverProfileRepository profiles,
                               DriverDocumentRepository documents,
                               VerificationHistoryRepository history,
                               UserRepository users,
                               StorageService storage,
                               NotificationService notifications,
                               AuditService audit) {
        this.profiles = profiles;
        this.documents = documents;
        this.history = history;
        this.users = users;
        this.storage = storage;
        this.notifications = notifications;
        this.audit = audit;
    }

    @Transactional
    public DriverProfileDto getOrCreateProfile(UUID userId) {
        requireDriver(userId);
        DriverProfile profile = profiles.findByUserId(userId).orElseGet(() -> {
            DriverProfile created = new DriverProfile();
            created.setUserId(userId);
            created.setVerificationStatus(VerificationStatus.PENDING);
            return profiles.save(created);
        });
        return DriverProfileDto.from(profile);
    }

    @Transactional
    public DriverProfileDto updateProfile(UUID userId, DriverProfileRequest request) {
        requireDriver(userId);
        DriverProfile profile = profiles.findByUserId(userId).orElseGet(() -> {
            DriverProfile created = new DriverProfile();
            created.setUserId(userId);
            return created;
        });
        if (request.licenseNumber() != null) {
            profile.setLicenseNumber(request.licenseNumber().trim());
        }
        if (request.licenseExpiry() != null) {
            profile.setLicenseExpiry(request.licenseExpiry());
        }
        profiles.save(profile);
        return DriverProfileDto.from(profile);
    }

    @Transactional
    public DriverDocumentDto uploadDocument(UUID userId, String docType, MultipartFile file) {
        requireDriver(userId);
        if (docType == null || docType.isBlank()) {
            throw ApiException.badRequest("A document type is required");
        }
        String key = storage.storeDocument(file, userId.toString());
        DriverDocument document = new DriverDocument();
        document.setDriverId(userId);
        document.setDocType(docType.trim().toUpperCase());
        document.setStorageKey(key);
        document.setContentType(file.getContentType());
        documents.save(document);
        return DriverDocumentDto.from(document);
    }

    @Transactional(readOnly = true)
    public List<DriverDocumentDto> listDocuments(UUID userId) {
        return documents.findByDriverIdOrderByCreatedAtAsc(userId).stream()
                .map(DriverDocumentDto::from)
                .toList();
    }

    @Transactional
    public DriverProfileDto submitForReview(UUID userId) {
        requireDriver(userId);
        DriverProfile profile = profiles.findByUserId(userId).orElseThrow(
                () -> ApiException.badRequest("Complete your driver profile before requesting verification"));
        if (profile.getVerificationStatus() == VerificationStatus.APPROVED) {
            throw ApiException.conflict("Your account is already verified");
        }
        if (documents.findByDriverIdOrderByCreatedAtAsc(userId).isEmpty()) {
            throw ApiException.badRequest("Upload at least one verification document before submitting");
        }
        profile.setVerificationStatus(VerificationStatus.PENDING);
        profile.setRejectionReason(null);
        profiles.save(profile);
        recordHistory(userId, VerificationStatus.PENDING, "Driver submitted documents for review", userId);
        audit.record(userId, "VERIFICATION_SUBMITTED", "DRIVER", userId.toString(), "Driver submitted verification documents");
        return DriverProfileDto.from(profile);
    }

    @Transactional(readOnly = true)
    public Page<DriverProfileDto> listByStatus(VerificationStatus status, Pageable pageable) {
        Page<DriverProfile> page = status == null
                ? profiles.findAll(pageable)
                : profiles.findByVerificationStatus(status, pageable);
        return page.map(DriverProfileDto::from);
    }

    @Transactional
    public DriverProfileDto decide(UUID actorId, UUID driverId, boolean approve, String note) {
        DriverProfile profile = profiles.findByUserId(driverId)
                .orElseThrow(() -> ApiException.notFound("Driver profile not found"));
        VerificationStatus status = approve ? VerificationStatus.APPROVED : VerificationStatus.REJECTED;
        profile.setVerificationStatus(status);
        profile.setTrusted(approve);
        profile.setRejectionReason(approve ? null : (note == null ? "Documents did not meet requirements" : note));
        profiles.save(profile);
        recordHistory(driverId, status, note, actorId);
        audit.record(actorId, approve ? "VERIFICATION_APPROVED" : "VERIFICATION_REJECTED",
                "DRIVER", driverId.toString(), note);

        User driver = users.findById(driverId).orElse(null);
        if (driver != null) {
            driver.setIdVerified(approve);
            users.save(driver);
            notifications.sendEmail(driver.getId(), driver.getEmail(),
                    approve ? "VERIFICATION_APPROVED" : "VERIFICATION_REJECTED",
                    approve ? "Your driver verification was approved" : "Your driver verification was rejected",
                    approve ? "You can now publish rides on Enroute."
                            : "Reason: " + profile.getRejectionReason(),
                    "verification:" + driverId + ":" + status);
        }
        return DriverProfileDto.from(profile);
    }

    @Transactional
    public DriverProfileDto suspend(UUID actorId, UUID driverId, String reason) {
        DriverProfile profile = profiles.findByUserId(driverId)
                .orElseThrow(() -> ApiException.notFound("Driver profile not found"));
        profile.setVerificationStatus(VerificationStatus.SUSPENDED);
        profile.setTrusted(false);
        profile.setRejectionReason(reason);
        profiles.save(profile);
        recordHistory(driverId, VerificationStatus.SUSPENDED, reason, actorId);
        audit.record(actorId, "VERIFICATION_SUSPENDED", "DRIVER", driverId.toString(), reason);
        return DriverProfileDto.from(profile);
    }

    @Transactional(readOnly = true)
    public List<VerificationHistory> history(UUID driverId) {
        return history.findByDriverIdOrderByCreatedAtDesc(driverId);
    }

    /** Whether the user currently has an approved driver profile. */
    @Transactional(readOnly = true)
    public boolean isVerified(UUID userId) {
        return profiles.findByUserId(userId)
                .map(p -> p.getVerificationStatus() == VerificationStatus.APPROVED)
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public long countByStatus(VerificationStatus status) {
        return profiles.countByVerificationStatus(status);
    }

    private void recordHistory(UUID driverId, VerificationStatus status, String note, UUID actorId) {
        VerificationHistory entry = new VerificationHistory();
        entry.setDriverId(driverId);
        entry.setStatus(status);
        entry.setNote(note);
        entry.setActorId(actorId);
        history.save(entry);
    }

    private void requireDriver(UUID userId) {
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
        if (user.getRole() != UserRole.DRIVER && user.getRole() != UserRole.BOTH && user.getRole() != UserRole.ADMIN) {
            throw ApiException.forbidden("Only drivers can manage verification details");
        }
    }
}
