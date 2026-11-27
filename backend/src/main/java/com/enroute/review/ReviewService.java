package com.enroute.review;

import com.enroute.booking.Booking;
import com.enroute.booking.BookingRepository;
import com.enroute.common.domain.Enums.BookingStatus;
import com.enroute.common.domain.Enums.FraudLabel;
import com.enroute.common.domain.Enums.ModerationStatus;
import com.enroute.common.domain.Enums.ReviewVisibility;
import com.enroute.common.exception.ApiException;
import com.enroute.common.web.ApiMapper;
import com.enroute.review.dto.CreateReviewRequest;
import com.enroute.review.dto.ReviewDto;
import com.enroute.ride.Ride;
import com.enroute.ride.RideRepository;
import com.enroute.user.User;
import com.enroute.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@Service
public class ReviewService {

    private final ReviewRepository reviews;
    private final ReviewAnalysisRepository analyses;
    private final RideRepository rides;
    private final BookingRepository bookings;
    private final UserRepository users;
    private final ReviewFraudDetector fraudDetector;
    private final ApiMapper mapper;

    public ReviewService(ReviewRepository reviews,
                         ReviewAnalysisRepository analyses,
                         RideRepository rides,
                         BookingRepository bookings,
                         UserRepository users,
                         ReviewFraudDetector fraudDetector,
                         ApiMapper mapper) {
        this.reviews = reviews;
        this.analyses = analyses;
        this.rides = rides;
        this.bookings = bookings;
        this.users = users;
        this.fraudDetector = fraudDetector;
        this.mapper = mapper;
    }

    @Transactional
    public ReviewDto create(UUID authorId, CreateReviewRequest request) {
        if (authorId.equals(request.targetUserId())) {
            throw ApiException.badRequest("You cannot review yourself");
        }
        Ride ride = rides.findById(request.rideId())
                .orElseThrow(() -> ApiException.notFound("Ride not found"));
        User author = users.findById(authorId)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        User target = users.findById(request.targetUserId())
                .orElseThrow(() -> ApiException.notFound("Review target not found"));

        UUID bookingId = resolveAndValidateParticipation(ride, authorId, request.targetUserId());

        if (reviews.existsByAuthorIdAndRideIdAndTargetUserId(authorId, ride.getId(), request.targetUserId())) {
            throw ApiException.conflict("You have already reviewed this participant for this ride");
        }

        Review review = new Review();
        review.setRideId(ride.getId());
        review.setBookingId(bookingId);
        review.setAuthorId(authorId);
        review.setTargetUserId(request.targetUserId());
        review.setRating(request.rating());
        review.setComment(request.comment() == null ? "" : request.comment().trim());

        ReviewFraudDetector.Analysis analysis = fraudDetector.analyse(
                author, request.rating(), review.getComment(), reviews.findByAuthorIdOrderByCreatedAtDesc(authorId));
        review.setVisibility(analysis.label() == FraudLabel.GENUINE_LIKELY
                ? ReviewVisibility.PUBLIC
                : ReviewVisibility.HIDDEN_PENDING);
        reviews.save(review);

        ReviewAnalysis record = new ReviewAnalysis();
        record.setReviewId(review.getId());
        record.setLabel(analysis.label());
        record.setRiskScore(analysis.riskScore());
        record.setMethod(ReviewFraudDetector.METHOD);
        record.setExplanation(analysis.explanation());
        record.setSentiment(analysis.sentiment());
        record.setAdminStatus(analysis.label() == FraudLabel.GENUINE_LIKELY
                ? ModerationStatus.APPROVED
                : ModerationStatus.PENDING);
        analyses.save(record);

        recalculateRating(target);

        return mapper.toReview(review);
    }

    @Transactional(readOnly = true)
    public List<ReviewDto> getPublicReviews(UUID userId) {
        return reviews.findByTargetUserIdAndVisibilityOrderByCreatedAtDesc(userId, ReviewVisibility.PUBLIC).stream()
                .map(mapper::toReview)
                .toList();
    }

    /** Recomputes the target user's aggregate rating from their currently public reviews. */
    @Transactional
    public void recalculateRating(UUID userId) {
        users.findById(userId).ifPresent(this::recalculateRating);
    }

    private UUID resolveAndValidateParticipation(Ride ride, UUID authorId, UUID targetUserId) {
        boolean authorIsDriver = ride.getDriverId().equals(authorId);
        if (authorIsDriver) {
            boolean targetBooked = bookings.existsByRideIdAndPassengerIdAndStatusIn(
                    ride.getId(), targetUserId,
                    List.of(BookingStatus.CONFIRMED, BookingStatus.COMPLETED));
            if (!targetBooked) {
                throw ApiException.badRequest("You can only review passengers who travelled on this ride");
            }
            return bookings.findByRideId(ride.getId()).stream()
                    .filter(b -> b.getPassengerId().equals(targetUserId))
                    .map(Booking::getId)
                    .findFirst()
                    .orElse(null);
        }
        if (!ride.getDriverId().equals(targetUserId)) {
            throw ApiException.badRequest("Passengers can only review the driver of the ride they booked");
        }
        return bookings.findByRideId(ride.getId()).stream()
                .filter(b -> b.getPassengerId().equals(authorId))
                .map(Booking::getId)
                .findFirst()
                .orElseThrow(() -> ApiException.badRequest("You can only review rides you booked"));
    }

    private void recalculateRating(User target) {
        List<Review> publicReviews =
                reviews.findByTargetUserIdAndVisibilityOrderByCreatedAtDesc(target.getId(), ReviewVisibility.PUBLIC);
        if (publicReviews.isEmpty()) {
            target.setRating(null);
        } else {
            double average = publicReviews.stream().mapToInt(Review::getRating).average().orElse(0);
            target.setRating(BigDecimal.valueOf(average).setScale(2, RoundingMode.HALF_UP));
        }
        users.save(target);
    }
}
