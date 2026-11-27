package com.enroute.verification;

import com.enroute.security.SecurityUtils;
import com.enroute.verification.dto.DriverDocumentDto;
import com.enroute.verification.dto.DriverProfileDto;
import com.enroute.verification.dto.DriverProfileRequest;
import com.enroute.verification.dto.VerificationHistoryDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/drivers")
@Tag(name = "Drivers", description = "Driver profile, documents and verification")
public class DriverController {

    private final VerificationService verificationService;

    public DriverController(VerificationService verificationService) {
        this.verificationService = verificationService;
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH','ADMIN')")
    @Operation(summary = "Get the authenticated driver's verification profile")
    public DriverProfileDto myProfile() {
        return verificationService.getOrCreateProfile(SecurityUtils.requireUserId());
    }

    @PutMapping("/me")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH','ADMIN')")
    @Operation(summary = "Update the authenticated driver's licence information")
    public DriverProfileDto updateProfile(@Valid @RequestBody DriverProfileRequest request) {
        return verificationService.updateProfile(SecurityUtils.requireUserId(), request);
    }

    @GetMapping("/me/documents")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH','ADMIN')")
    @Operation(summary = "List the authenticated driver's uploaded documents")
    public List<DriverDocumentDto> myDocuments() {
        return verificationService.listDocuments(SecurityUtils.requireUserId());
    }

    @PostMapping("/me/documents")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH','ADMIN')")
    @Operation(summary = "Upload a verification document (image or PDF)")
    public DriverDocumentDto uploadDocument(@RequestParam("file") MultipartFile file,
                                            @RequestParam("docType") String docType) {
        return verificationService.uploadDocument(SecurityUtils.requireUserId(), docType, file);
    }

    @PostMapping("/me/submit")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH','ADMIN')")
    @Operation(summary = "Submit documents for admin verification")
    public DriverProfileDto submit() {
        return verificationService.submitForReview(SecurityUtils.requireUserId());
    }

    @GetMapping("/me/history")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH','ADMIN')")
    @Operation(summary = "Get the authenticated driver's verification history")
    public List<VerificationHistoryDto> history() {
        return verificationService.history(SecurityUtils.requireUserId()).stream()
                .map(VerificationHistoryDto::from)
                .toList();
    }
}
