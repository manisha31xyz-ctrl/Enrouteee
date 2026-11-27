package com.enroute.ride;

import com.enroute.common.web.MessageResponse;
import com.enroute.ride.dto.CreateRideRequest;
import com.enroute.ride.dto.PopularRouteDto;
import com.enroute.ride.dto.RideDto;
import com.enroute.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/rides")
@Tag(name = "Rides", description = "Search, publish and manage carpool rides")
public class RideController {

    private final RideService rideService;

    public RideController(RideService rideService) {
        this.rideService = rideService;
    }

    @GetMapping
    @Operation(summary = "Search scheduled rides (paged)")
    public Page<RideDto> search(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Integer seats,
            @RequestParam(required = false) Boolean instantBook,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return rideService.search(from, to, date, seats, instantBook, maxPrice, sort, page, size,
                SecurityUtils.userIdOrNull());
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "List rides published by the authenticated driver (with passenger bookings)")
    public List<RideDto> myRides() {
        return rideService.getMyRides(SecurityUtils.requireUserId());
    }

    @GetMapping("/popular")
    @Operation(summary = "Popular aggregated routes for the landing page")
    public List<PopularRouteDto> popularRoutes() {
        return rideService.getPopularRoutes();
    }

    @GetMapping("/cities")
    @Operation(summary = "Distinct origin/destination cities")
    public List<String> cities() {
        return rideService.getCities();
    }

    @GetMapping("/vehicle-types")
    @Operation(summary = "Distinct vehicle types offered")
    public List<String> vehicleTypes() {
        return rideService.getVehicleTypes();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a single ride by id")
    public RideDto get(@PathVariable UUID id) {
        return rideService.get(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "Publish a new ride")
    public RideDto create(@Valid @RequestBody CreateRideRequest request) {
        return rideService.create(SecurityUtils.requireUserId(), request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "Update a ride owned by the authenticated driver")
    public RideDto update(@PathVariable UUID id, @Valid @RequestBody CreateRideRequest request) {
        return rideService.update(SecurityUtils.requireUserId(), id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "Cancel a ride owned by the authenticated driver")
    public MessageResponse delete(@PathVariable UUID id) {
        rideService.delete(SecurityUtils.requireUserId(), id);
        return MessageResponse.of("Ride cancelled");
    }
}
