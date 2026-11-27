package com.enroute.ride;

import com.enroute.common.domain.Enums.RideStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public interface RideRepository extends JpaRepository<Ride, UUID>, JpaSpecificationExecutor<Ride> {

    List<Ride> findByDriverIdOrderByDepartureTimeDesc(UUID driverId);

    List<Ride> findByStatusAndDepartureTimeBefore(RideStatus status, OffsetDateTime cutoff);

    List<Ride> findByStatusAndDepartureTimeAfter(RideStatus status, OffsetDateTime cutoff);

    List<Ride> findByStatusAndDepartureTimeBetween(RideStatus status, OffsetDateTime from, OffsetDateTime to);

    List<Ride> findByStatusInAndDepartureTimeBefore(List<RideStatus> statuses, OffsetDateTime cutoff);

    Page<Ride> findByStatus(RideStatus status, Pageable pageable);

    long countByStatus(RideStatus status);

    long countByDriverId(UUID driverId);

    long countByDriverIdAndStatus(UUID driverId, RideStatus status);

    @Query("select distinct r.origin from Ride r where r.origin is not null order by r.origin")
    List<String> findDistinctOrigins();

    @Query("select distinct r.destination from Ride r where r.destination is not null order by r.destination")
    List<String> findDistinctDestinations();

    @Query("select distinct r.vehicleType from Ride r where r.vehicleType is not null order by r.vehicleType")
    List<String> findDistinctVehicleTypes();

    @Query("select r.origin, r.destination, min(r.pricePerSeat), count(r) from Ride r where r.status = 'SCHEDULED' group by r.origin, r.destination order by count(r) desc")
    List<Object[]> findPopularRoutes(Pageable pageable);

    @Query("select r.origin, r.destination, count(r), min(r.pricePerSeat), avg(r.distanceMiles) from Ride r where r.status = 'SCHEDULED' group by r.origin, r.destination order by count(r) desc")
    List<Object[]> findCommonRouteStats(Pageable pageable);
}
