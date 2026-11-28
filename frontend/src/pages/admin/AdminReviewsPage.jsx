import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import { Textarea } from '../../components/common/Textarea';
import { Modal } from '../../components/common/Modal';
import { Tabs } from '../../components/common/Tabs';
import { StarRating } from '../../components/common/StarRating';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { Pagination } from '../../components/common/Pagination';
import { statusMeta } from '../../utils/enums';
import { formatDate, extractApiError } from '../../utils/formatters';

const PAGE_SIZE = 10;

const TABS = [
  { id: 'flagged', label: 'Flagged queue', icon: 'flag' },
  { id: 'all', label: 'All reviews', icon: 'reviews' },
];

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

const DECISION_OPTIONS = [
  { value: 'APPROVED', label: 'Approve' },
  { value: 'REJECTED', label: 'Reject' },
];

function MetaBadge({ kind, value }) {
  if (!value) return <Badge variant="neutral">—</Badge>;
  const meta = statusMeta(kind, value);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

function riskVariant(score) {
  const n = Number(score);
  if (Number.isNaN(n)) return 'neutral';
  if (n >= 70) return 'error';
  if (n >= 40) return 'warning';
  return 'success';
}

export default function AdminReviewsPage() {
  const [tab, setTab] = useState('flagged');
  const [status, setStatus] = useState('ALL');
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [moderating, setModerating] = useState(null);
  const [decision, setDecision] = useState('APPROVED');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data =
        tab === 'flagged'
          ? await adminService.getFlaggedReviews({ page, size: PAGE_SIZE })
          : await adminService.getReviews({
              status: status === 'ALL' ? undefined : status,
              page,
              size: PAGE_SIZE,
            });
      setItems(data?.content || []);
      setTotalPages(data?.totalPages || 1);
      setTotalElements(data?.totalElements || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [tab, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleTabChange = (id) => {
    setTab(id);
    setPage(0);
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(0);
  };

  const openModerate = (review) => {
    setModerating(review);
    setDecision('APPROVED');
    setNote('');
  };

  const handleModerate = async () => {
    if (!moderating) return;
    setSaving(true);
    try {
      await adminService.moderateReview(moderating.reviewId, {
        decision,
        note: note.trim() || undefined,
      });
      toast.success(decision === 'APPROVED' ? 'Review approved.' : 'Review rejected.');
      setModerating(null);
      setNote('');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Reviews"
        eyebrow="Admin"
        icon="star"
        description="Moderate reviews and inspect fraud-detection signals. Fraud details are visible to admins only."
        actions={<span className="text-sm text-on-surface-variant">{totalElements} reviews</span>}
      />

      <Tabs tabs={TABS} value={tab} onChange={handleTabChange} className="mb-6" />

      {tab === 'all' && (
        <Card className="mb-6">
          <Select
            label="Moderation status"
            value={status}
            onChange={(e) => handleStatusChange(e.target.value)}
            options={STATUS_FILTERS}
            wrapperClassName="sm:w-64"
          />
        </Card>
      )}

      {loading && <SkeletonList count={3} lines={3} />}
      {!loading && error && <ErrorState title="Couldn't load reviews" message={error} onRetry={load} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          icon={tab === 'flagged' ? 'flag' : 'reviews'}
          title={tab === 'flagged' ? 'Nothing to moderate' : 'No reviews found'}
          description={
            tab === 'flagged'
              ? 'The fraud queue is empty — no reviews are awaiting moderation.'
              : 'No reviews match this filter.'
          }
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-4">
          {items.map((review) => (
            <Card key={review.reviewId} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StarRating value={review.rating} size="sm" showValue />
                    <span className="text-xs text-on-surface-variant">· review #{review.reviewId}</span>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Author <span className="font-mono">{review.authorId || '—'}</span>
                    {' → '}
                    Target <span className="font-mono">{review.targetUserId || '—'}</span>
                    {review.rideId && (
                      <>
                        {' · '}Ride <span className="font-mono">#{review.rideId}</span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <MetaBadge kind="fraudLabel" value={review.fraudLabel} />
                  <MetaBadge kind="moderationStatus" value={review.adminStatus} />
                  <MetaBadge kind="reviewVisibility" value={review.visibility} />
                </div>
              </div>

              {review.comment && (
                <p className="text-sm text-on-surface leading-relaxed">{review.comment}</p>
              )}

              {/* Admin-only fraud detection details */}
              <div className="rounded-xl bg-surface-container-low border border-brand-border p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Fraud detection signals (admin only)
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-on-surface-variant">Risk score:</span>
                  <Badge variant={riskVariant(review.riskScore)}>
                    {review.riskScore ?? '—'}
                  </Badge>
                  {review.method && (
                    <span className="text-on-surface-variant">
                      Method: <span className="text-on-surface">{review.method}</span>
                    </span>
                  )}
                  {review.sentiment && (
                    <span className="text-on-surface-variant">
                      Sentiment: <span className="text-on-surface">{review.sentiment}</span>
                    </span>
                  )}
                </div>
                {review.explanation && (
                  <p className="text-xs text-on-surface-variant leading-relaxed">{review.explanation}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-on-surface-variant">Created {formatDate(review.createdAt)}</span>
                <Button variant="secondary" size="sm" onClick={() => openModerate(review)}>
                  Moderate
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />

      <Modal
        isOpen={Boolean(moderating)}
        onClose={() => setModerating(null)}
        title="Moderate review"
        subtitle={moderating ? `Review #${moderating.reviewId}` : ''}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <Select
            label="Decision"
            value={decision}
            onChange={(e) => setDecision(e.target.value)}
            options={DECISION_OPTIONS}
          />
          <Textarea
            label="Note (optional)"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason for the moderation decision"
          />
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button variant="secondary" onClick={() => setModerating(null)} disabled={saving}>Cancel</Button>
            <Button
              variant={decision === 'APPROVED' ? 'primary' : 'danger'}
              onClick={handleModerate}
              loading={saving}
            >
              {decision === 'APPROVED' ? 'Approve review' : 'Reject review'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
