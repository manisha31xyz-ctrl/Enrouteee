package com.enroute.booking;

import com.enroute.booking.dto.BookingDto;
import com.enroute.booking.dto.CreateBookingRequest;
import com.enroute.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
@Tag(name = "Bookings", description = "Seat reservations on rides")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    @Operation(summary = "Create a seat booking on a ride")
    public BookingDto create(@Valid @RequestBody CreateBookingRequest request) {
        return bookingService.create(SecurityUtils.requireUserId(), request);
    }

    @GetMapping("/my")
    @Operation(summary = "List bookings made by the authenticated passenger")
    public List<BookingDto> myBookings() {
        return bookingService.getMyBookings(SecurityUtils.requireUserId());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a booking (passenger or ride driver)")
    public BookingDto get(@PathVariable UUID id) {
        return bookingService.get(SecurityUtils.requireUserId(), id);
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Cancel a booking (passenger only)")
    public BookingDto cancel(@PathVariable UUID id) {
        return bookingService.cancel(SecurityUtils.requireUserId(), id);
    }

    @PatchMapping("/{id}/accept")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "Accept a pending booking (ride driver only)")
    public BookingDto accept(@PathVariable UUID id) {
        return bookingService.accept(SecurityUtils.requireUserId(), id);
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "Reject a pending booking (ride driver only)")
    public BookingDto reject(@PathVariable UUID id) {
        return bookingService.reject(SecurityUtils.requireUserId(), id);
    }
}
