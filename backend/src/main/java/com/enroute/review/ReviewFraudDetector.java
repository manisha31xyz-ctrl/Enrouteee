package com.enroute.review;

import com.enroute.common.domain.Enums.FraudLabel;
import com.enroute.user.User;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Deterministic, explainable heuristic scoring for review fraud.
 *
 * <p>This is intentionally a transparent rule engine rather than a machine-learned
 * model: every signal that contributes to the score is recorded in the explanation
 * so moderators can audit exactly why a review was flagged. No prediction is
 * fabricated — the score is the literal sum of the triggered signal weights.
 */
@Component
public class ReviewFraudDetector {

    public static final String METHOD = "heuristic-v1";

    private static final Pattern CONTACT_PATTERN =
            Pattern.compile("(?i)(https?://|www\\.|whatsapp|telegram|\\+?\\d{7,}|promo|discount code|click here)");

    /** Result of analysing a single review. */
    public record Analysis(FraudLabel label, BigDecimal riskScore, String explanation, String sentiment) {
    }

    public Analysis analyse(User author, int rating, String comment, List<Review> priorReviewsByAuthor) {
        List<String> signals = new ArrayList<>();
        double risk = 0.0;
        String text = comment == null ? "" : comment.trim();

        if (text.length() < 15 && (rating == 5 || rating == 1)) {
            risk += 0.25;
            signals.add("very short comment paired with an extreme rating (" + rating + "/5)");
        }
        if (CONTACT_PATTERN.matcher(text).find()) {
            risk += 0.40;
            signals.add("comment contains external contact or promotional patterns");
        }
        if (hasDuplicateText(text, priorReviewsByAuthor)) {
            risk += 0.35;
            signals.add("identical review text was already posted by the same author");
        }
        if (author != null && author.getCreatedAt() != null) {
            long ageHours = Duration.between(author.getCreatedAt(), OffsetDateTime.now(ZoneOffset.UTC)).toHours();
            if (ageHours < 24) {
                risk += 0.15;
                signals.add("reviewer account is less than 24 hours old");
            }
        }
        if ((rating == 5 || rating == 1) && text.length() < 25) {
            risk += 0.10;
            signals.add("extreme rating without substantive detail");
        }

        double capped = Math.min(risk, 1.0);
        BigDecimal score = BigDecimal.valueOf(capped).setScale(4, RoundingMode.HALF_UP);
        FraudLabel label;
        if (capped < 0.30) {
            label = FraudLabel.GENUINE_LIKELY;
        } else if (capped < 0.60) {
            label = FraudLabel.SUSPICIOUS;
        } else {
            label = FraudLabel.POTENTIALLY_FRAUDULENT;
        }

        String explanation = signals.isEmpty()
                ? "No fraud signals detected; review is consistent with genuine feedback."
                : "Signals: " + String.join("; ", signals) + ".";
        return new Analysis(label, score, explanation, sentimentOf(rating));
    }

    private boolean hasDuplicateText(String text, List<Review> prior) {
        if (!StringUtils.hasText(text) || prior == null) {
            return false;
        }
        String normalized = normalize(text);
        return prior.stream()
                .map(Review::getComment)
                .filter(StringUtils::hasText)
                .map(this::normalize)
                .anyMatch(normalized::equals);
    }

    private String normalize(String value) {
        return value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private String sentimentOf(int rating) {
        if (rating >= 4) {
            return "POSITIVE";
        }
        if (rating == 3) {
            return "NEUTRAL";
        }
        return "NEGATIVE";
    }
}
