package com.enroute.pricing;

import com.enroute.pricing.dto.PriceEstimateDto;
import com.enroute.pricing.dto.PriceEstimateRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/pricing")
@Tag(name = "Pricing", description = "Transparent dynamic pricing suggestions")
public class PricingController {

    private final PricingService pricingService;

    public PricingController(PricingService pricingService) {
        this.pricingService = pricingService;
    }

    @PostMapping("/estimate")
    @Operation(summary = "Estimate a fare from explicit route inputs")
    public PriceEstimateDto estimate(@Valid @RequestBody PriceEstimateRequest request) {
        return pricingService.estimate(request);
    }

    @GetMapping("/rides/{rideId}")
    @Operation(summary = "Suggest a fare for an existing ride")
    public PriceEstimateDto suggestForRide(@PathVariable UUID rideId) {
        return pricingService.suggestForRide(rideId);
    }
}
