package com.enroute.ai.reliability;

import com.enroute.ai.reliability.dto.ReliabilityDto;
import com.enroute.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/ai/reliability")
@Tag(name = "Reliability", description = "Explainable driver reliability scoring")
public class ReliabilityController {

    private final ReliabilityService reliabilityService;

    public ReliabilityController(ReliabilityService reliabilityService) {
        this.reliabilityService = reliabilityService;
    }

    @GetMapping("/me")
    @Operation(summary = "Compute the authenticated driver's reliability score")
    public ReliabilityDto mine() {
        return reliabilityService.score(SecurityUtils.requireUserId());
    }

    @GetMapping("/{driverId}")
    @Operation(summary = "Get the most recent reliability assessment for a driver")
    public ReliabilityDto forDriver(@PathVariable UUID driverId) {
        return reliabilityService.latest(driverId);
    }
}
