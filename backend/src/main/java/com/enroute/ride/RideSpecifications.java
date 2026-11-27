package com.enroute.ride;

import com.enroute.common.domain.Enums.RideStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

/** Composable JPA Specifications for ride search. */
public final class RideSpecifications {

    private RideSpecifications() {
    }

    public static Specification<Ride> isScheduled() {
        return (root, query, cb) -> cb.equal(root.get("status"), RideStatus.SCHEDULED);
    }

    public static Specification<Ride> originMatches(String from) {
        return like("origin", from);
    }

    public static Specification<Ride> destinationMatches(String to) {
        return like("destination", to);
    }

    public static Specification<Ride> hasAtLeastSeats(Integer seats) {
        if (seats == null || seats < 1) {
            return null;
        }
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("availableSeats"), seats);
    }

    public static Specification<Ride> instantBookOnly(Boolean instantBook) {
        if (instantBook == null || !instantBook) {
            return null;
        }
        return (root, query, cb) -> cb.isTrue(root.get("instantBook"));
    }

    public static Specification<Ride> maxPrice(BigDecimal maxPrice) {
        if (maxPrice == null) {
            return null;
        }
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("pricePerSeat"), maxPrice);
    }

    public static Specification<Ride> departsOn(LocalDate date) {
        if (date == null) {
            return null;
        }
        OffsetDateTime start = date.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime end = date.plusDays(1).atStartOfDay().atOffset(ZoneOffset.UTC);
        return (root, query, cb) -> cb.and(
                cb.greaterThanOrEqualTo(root.get("departureTime"), start),
                cb.lessThan(root.get("departureTime"), end));
    }

    /** Builds the search specification from the optional query parameters. */
    public static Specification<Ride> search(String from, String to, LocalDate date, Integer seats,
                                             Boolean instantBook, BigDecimal maxPrice, boolean includeWomenOnly) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), RideStatus.SCHEDULED));
            predicates.add(cb.greaterThan(root.get("departureTime"), OffsetDateTime.now(ZoneOffset.UTC)));
            if (!includeWomenOnly) {
                // Women-only rides are only visible to users who declared themselves female.
                predicates.add(cb.isFalse(root.get("womenOnly")));
            }
            if (from != null && !from.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("origin")), "%" + from.trim().toLowerCase() + "%"));
            }
            if (to != null && !to.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("destination")), "%" + to.trim().toLowerCase() + "%"));
            }
            if (seats != null && seats >= 1) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("availableSeats"), seats));
            }
            if (instantBook != null && instantBook) {
                predicates.add(cb.isTrue(root.get("instantBook")));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("pricePerSeat"), maxPrice));
            }
            if (date != null) {
                OffsetDateTime start = date.atStartOfDay().atOffset(ZoneOffset.UTC);
                OffsetDateTime end = date.plusDays(1).atStartOfDay().atOffset(ZoneOffset.UTC);
                predicates.add(cb.greaterThanOrEqualTo(root.get("departureTime"), start));
                predicates.add(cb.lessThan(root.get("departureTime"), end));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static Specification<Ride> like(String field, String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return (root, query, cb) -> cb.like(cb.lower(root.get(field)), "%" + value.trim().toLowerCase() + "%");
    }
}
