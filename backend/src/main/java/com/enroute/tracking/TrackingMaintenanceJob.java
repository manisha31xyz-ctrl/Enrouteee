package com.enroute.tracking;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Applies the tracking data retention policy (§17): location pings are deleted once
 * older than {@code enroute.tracking.retention-days} and expired share links are revoked.
 */
@Component
public class TrackingMaintenanceJob {

    private static final Logger log = LoggerFactory.getLogger(TrackingMaintenanceJob.class);

    private final TrackingService trackingService;

    public TrackingMaintenanceJob(TrackingService trackingService) {
        this.trackingService = trackingService;
    }

    @Scheduled(fixedDelayString = "${enroute.tracking.cleanup-interval:PT1H}",
            initialDelayString = "${enroute.tracking.cleanup-initial-delay:PT2M}")
    public void purgeExpiredTrackingData() {
        try {
            trackingService.purgeExpiredLocations();
        } catch (RuntimeException ex) {
            log.warn("Tracking retention job failed: {}", ex.getMessage());
        }
    }
}
