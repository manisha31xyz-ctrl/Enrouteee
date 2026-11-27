import { useState } from 'react';
import { Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from './Modal';
import { Button } from './Button';
import { reviewService } from '../../services/reviewService';
import { extractApiError } from '../../utils/formatters';

export function ReviewModal({ isOpen, onClose, rideId, targetUserId, targetUserName, onSuccess }) {
  const [rating, setRating] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error('Please enter a short comment about your trip.');
      return;
    }

    setSubmitting(true);
    try {
      // TODO [SPRING BOOT]: Persist passenger review for driver after ride completion | POST /api/reviews | request: { rideId, targetUserId, rating, comment } | response: ReviewDto
      await reviewService.createReview({
        rideId,
        targetUserId,
        rating,
        comment: comment.trim(),
      });
      toast.success('Thank you! Your review has been submitted.');
      setComment('');
      setRating(5);
      if (onSuccess) onSuccess();
      onClose();
    } catch (error) {
      toast.error(extractApiError(error, 'Failed to submit review.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rate your journey"
      subtitle={targetUserName ? `Share your experience travelling with ${targetUserName}` : undefined}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-2">
            Overall rating
          </label>
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((value) => {
              const active = value <= (hovered || rating);
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  onMouseEnter={() => setHovered(value)}
                  onMouseLeave={() => setHovered(0)}
                  aria-label={`${value} star${value > 1 ? 's' : ''}`}
                  className="p-1.5 rounded-lg hover:bg-surface-container-low transition-colors"
                >
                  <Star
                    className={`w-7 h-7 transition-colors ${
                      active ? 'fill-secondary text-secondary' : 'text-outline-variant'
                    }`}
                  />
                </button>
              );
            })}
            <span className="ml-2 text-sm font-semibold text-primary">{rating} / 5</span>
          </div>
        </div>

        <div>
          <label
            htmlFor="review-comment"
            className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5"
          >
            Your review
          </label>
          <textarea
            id="review-comment"
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Was the pickup punctual, the car comfortable, and the company pleasant?"
            className="w-full rounded-xl bg-surface-container-low border border-brand-border px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            Submit review
          </Button>
        </div>
      </form>
    </Modal>
  );
}
