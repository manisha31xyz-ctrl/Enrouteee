package com.enroute.cancellation;

import com.enroute.booking.Booking;
import com.enroute.common.domain.Enums.CompensationStatus;
import com.enroute.config.AppProperties;
import com.enroute.ride.Ride;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

/**
 * Records cancellations and applies the compensation policy defined in
 * {@code enroute.cancellation.*}. Nothing is transferred automatically — every
 * compensation row is written with an explicit, auditable status.
 */
@Service
public class CancellationService {

    private final CancellationRepository cancellations;
    private final CompensationRecordRepository compensations;
    private final AppProperties properties;

    public CancellationService(CancellationRepository cancellations,
                               CompensationRecordRepository compensations,
                               AppProperties properties) {
        this.cancellations = cancellations;
        this.compensations = compensations;
        this.properties = properties;
    }

    @Transactional
    public Cancellation passengerCancelled(Booking booking, Ride ride, UUID passengerId, String reason) {
        int minutesBefore = minutesBefore(ride);
        int freeWindowMinutes = properties.getCancellation().getFreeWindowHours() * 60;
        Cancellation cancellation = new Cancellation();
        cancellation.setBookingId(booking.getId());
        cancellation.setRideId(ride.getId());
        cancellation.setActorId(passengerId);
        cancellation.setActorRole("PASSENGER");
        cancellation.setReason(reason);
        cancellation.setMinutesBefore(minutesBefore);

        if (minutesBefore >= freeWindowMinutes) {
            cancellation.setPolicyCode("PASSENGER_FREE_CANCEL");
            cancellation.setExplanation("Cancelled " + minutesBefore + " minutes before departure, outside the "
                    + properties.getCancellation().getFreeWindowHours() + "-hour free window. No compensation applied.");
        } else {
            cancellation.setPolicyCode("PASSENGER_LATE_CANCEL");
            cancellation.setExplanation("Cancelled " + minutesBefore + " minutes before departure, inside the "
                    + properties.getCancellation().getFreeWindowHours() + "-hour window. Driver compensation recorded.");
            cancellations.save(cancellation);
            BigDecimal amount = percentage(booking.getTotalPrice(),
                    properties.getCancellation().getLatePassengerPercent());
            if (amount.signum() > 0) {
                recordCompensation(cancellation.getId(), ride.getDriverId(), amount,
                        "Late-cancellation compensation owed to driver for booking " + booking.getId());
            }
            return cancellation;
        }
        return cancellations.save(cancellation);
    }

    @Transactional
    public Cancellation driverCancelled(Ride ride, Booking booking, UUID driverId) {
        Cancellation cancellation = new Cancellation();
        cancellation.setBookingId(booking.getId());
        cancellation.setRideId(ride.getId());
        cancellation.setActorId(driverId);
        cancellation.setActorRole("DRIVER");
        cancellation.setReason("Driver cancelled the ride");
        cancellation.setMinutesBefore(minutesBefore(ride));
        cancellation.setPolicyCode("DRIVER_CANCEL_FULL_COMPENSATION");
        cancellation.setExplanation("Driver cancelled the ride. Full refund/compensation recorded for the passenger.");
        cancellations.save(cancellation);
        BigDecimal amount = percentage(booking.getTotalPrice(),
                properties.getCancellation().getDriverCancelPercent());
        if (amount.signum() > 0) {
            recordCompensation(cancellation.getId(), booking.getPassengerId(), amount,
                    "Driver-cancellation compensation owed to passenger for booking " + booking.getId());
        }
        return cancellation;
    }

    private void recordCompensation(UUID cancellationId, UUID beneficiaryId, BigDecimal amount, String explanation) {
        CompensationRecord record = new CompensationRecord();
        record.setCancellationId(cancellationId);
        record.setBeneficiaryId(beneficiaryId);
        record.setAmount(amount);
        record.setStatus(CompensationStatus.RECORDED_NOT_TRANSFERRED);
        record.setExplanation(explanation);
        compensations.save(record);
    }

    private int minutesBefore(Ride ride) {
        if (ride.getDepartureTime() == null) {
            return 0;
        }
        long minutes = Duration.between(OffsetDateTime.now(ZoneOffset.UTC), ride.getDepartureTime()).toMinutes();
        return (int) minutes;
    }

    private BigDecimal percentage(BigDecimal base, int percent) {
        if (base == null) {
            return BigDecimal.ZERO;
        }
        return base.multiply(BigDecimal.valueOf(percent))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }
}
