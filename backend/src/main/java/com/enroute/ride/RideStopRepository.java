package com.enroute.ride;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RideStopRepository extends JpaRepository<RideStop, UUID> {

    List<RideStop> findByRideIdOrderByStopOrderAsc(UUID rideId);

    void deleteByRideId(UUID rideId);
}
