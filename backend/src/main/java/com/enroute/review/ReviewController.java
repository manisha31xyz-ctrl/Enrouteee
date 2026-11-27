package com.enroute.review;

import com.enroute.review.dto.CreateReviewRequest;
import com.enroute.review.dto.ReviewDto;
import com.enroute.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/reviews")
@Tag(name = "Reviews", description = "Ratings and reviews for rides and participants")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping
    @Operation(summary = "Submit a rating and review after a ride")
    public ReviewDto create(@Valid @RequestBody CreateReviewRequest request) {
        return reviewService.create(SecurityUtils.requireUserId(), request);
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "List public reviews received by a user")
    public List<ReviewDto> userReviews(@PathVariable UUID userId) {
        return reviewService.getPublicReviews(userId);
    }
}
