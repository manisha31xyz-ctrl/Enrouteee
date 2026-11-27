package com.enroute.booking;

import com.enroute.common.domain.Enums.BookingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface BookingRepository extends JpaRepository<Booking, UUID> {

    List<Booking> findByPassengerIdOrderByCreatedAtDesc(UUID passengerId);

    List<Booking> findByRideId(UUID rideId);

    List<Booking> findByRideIdIn(List<UUID> rideIds);

    long countByRideIdAndStatus(UUID rideId, BookingStatus status);

    long countByStatus(BookingStatus status);

    Page<Booking> findByStatus(BookingStatus status, Pageable pageable);

    @Query("select coalesce(sum(b.totalPrice), 0) from Booking b where b.status in ('CONFIRMED','COMPLETED')")
    BigDecimal sumConfirmedRevenue();

    @Query("select coalesce(sum(b.seatsBooked), 0) from Booking b where b.rideId = :rideId and b.status in ('PENDING','CONFIRMED','COMPLETED')")
    int sumActiveSeats(@Param("rideId") UUID rideId);

    boolean existsByRideIdAndPassengerIdAndStatusIn(UUID rideId, UUID passengerId, java.util.Collection<BookingStatus> statuses);
}
