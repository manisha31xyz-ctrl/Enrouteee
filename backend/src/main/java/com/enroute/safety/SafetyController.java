package com.enroute.safety;

import com.enroute.common.web.MessageResponse;
import com.enroute.safety.dto.EmergencyContactDto;
import com.enroute.safety.dto.EmergencyContactRequest;
import com.enroute.safety.dto.SafetyEventDto;
import com.enroute.safety.dto.SafetyReportRequest;
import com.enroute.safety.dto.SosRequest;
import com.enroute.safety.dto.SosResponse;
import com.enroute.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/safety")
@Tag(name = "Safety", description = "Emergency contacts, SOS, live-sharing and safety reports")
public class SafetyController {

    private final SafetyService safetyService;

    public SafetyController(SafetyService safetyService) {
        this.safetyService = safetyService;
    }

    @GetMapping("/contacts")
    @Operation(summary = "List the authenticated user's emergency contacts")
    public List<EmergencyContactDto> contacts() {
        return safetyService.listContacts(SecurityUtils.requireUserId());
    }

    @PostMapping("/contacts")
    @Operation(summary = "Add an emergency contact")
    public EmergencyContactDto addContact(@Valid @RequestBody EmergencyContactRequest request) {
        return safetyService.addContact(SecurityUtils.requireUserId(), request);
    }

    @PutMapping("/contacts/{id}")
    @Operation(summary = "Update an emergency contact")
    public EmergencyContactDto updateContact(@PathVariable UUID id,
                                             @Valid @RequestBody EmergencyContactRequest request) {
        return safetyService.updateContact(SecurityUtils.requireUserId(), id, request);
    }

    @DeleteMapping("/contacts/{id}")
    @Operation(summary = "Delete an emergency contact")
    public MessageResponse deleteContact(@PathVariable UUID id) {
        safetyService.deleteContact(SecurityUtils.requireUserId(), id);
        return MessageResponse.of("Emergency contact deleted");
    }

    @PostMapping("/sos")
    @Operation(summary = "Trigger an SOS: notify emergency contacts, share live location and record the event")
    public SosResponse sos(@Valid @RequestBody(required = false) SosRequest request) {
        SosRequest payload = request == null ? new SosRequest(null, null, null, null) : request;
        return safetyService.triggerSos(SecurityUtils.requireUserId(), payload);
    }

    @PostMapping("/report")
    @Operation(summary = "File a non-emergency safety incident report")
    public SafetyEventDto report(@Valid @RequestBody SafetyReportRequest request) {
        return safetyService.submitReport(SecurityUtils.requireUserId(), request);
    }

    @GetMapping("/events")
    @Operation(summary = "List the authenticated user's own safety events")
    public List<SafetyEventDto> myEvents() {
        return safetyService.listMyEvents(SecurityUtils.requireUserId());
    }

    @GetMapping("/events/all")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "List all safety events (admin)")
    public Page<SafetyEventDto> allEvents(@RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "20") int size) {
        return safetyService.listAllEvents(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
    }
}
