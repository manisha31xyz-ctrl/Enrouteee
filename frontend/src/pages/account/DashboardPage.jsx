import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { bookingService } from '../../services/bookingService';
import { reviewService } from '../../services/reviewService';
import { routeService } from '../../services/routeService';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { Tabs } from '../../components/common/Tabs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { BookingCard } from '../../components/bookings/BookingCard';
import { ReviewModal } from '../../components/common/ReviewModal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { formatCurrency, extractApiError } from '../../utils/formatters';
import { ArrowRight, Sparkles, BellOff, ShieldCheck, Compass } from 'lucide-react';

/**
 * Passenger dashboard — upcoming trips, booking history, saved corridors, reviews,
 * AI assistant entry point and a documented notifications dependency.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [corridors, setCorridors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [reviewTarget, setReviewTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      // TODO [SPRING BOOT]: Passenger bookings | GET /api/bookings/my | response: List<BookingDto>
      const [bookingsData, corridorsData] = await Promise.all([
        bookingService.getMyBookings().catch(() => []),
        routeService.getCommonRoutes(6).catch(() => []),
      ]);
      setBookings(Array.isArray(bookingsData) ? bookingsData : []);
      setCorridors(Array.isArray(corridorsData) ? corridorsData : []);
      if (user?.id) {
        // TODO [SPRING BOOT]: Public reviews for a user | GET /api/reviews/user/{userId} | response: List<ReviewDto>
        const reviewsData = await reviewService.getUserReviews(user.id).catch(() => []);
        setReviews(Array.isArray(reviewsData) ? reviewsData : []);
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  const now = new Date();
  const upcoming = bookings.filter(
    (b) => (b.status === 'CONFIRMED' || b.status === 'PENDING') && (!b.ride?.departureTime || new Date(b.ride.departureTime) > now)
  );
  const past = bookings.filter(
    (b) => b.status === 'COMPLETED' || b.status === 'CANCELLED' || (b.ride?.departureTime && new Date(b.ride.departureTime) <= now)
  );
  const pendingRequests = bookings.filter((b) => b.status === 'PENDING');
  const completed = bookings.filter((b) => b.status === 'COMPLETED');
  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '—';

  const tabs = [
    { id: 'upcoming', label: 'Upcoming', icon: 'event_upcoming', count: upcoming.length },
    { id: 'past', label: 'History', icon: 'history', count: past.length },
  ];

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.fullName?.split(' ')[0] || 'traveller'}`}
        eyebrow="Passenger dashboard"
        icon="dashboard"
        description="Your trips, requests and travel recommendations in one place."
        actions={
          <>
            <Link to="/search">
              <Button variant="secondary"><Compass className="w-4 h-4" />Find a ride</Button>
            </Link>
            <Link to="/assistant">
              <Button variant="primary"><Sparkles className="w-4 h-4" />Ask the assistant</Button>
            </Link>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Upcoming trips" value={upcoming.length} icon="event_upcoming" tone="lime" />
        <StatCard label="Pending requests" value={pendingRequests.length} icon="pending_actions" tone="warning" hint="Awaiting driver approval" />
        <StatCard label="Completed trips" value={completed.length} icon="check_circle" tone="success" />
        <StatCard label="Your rating" value={avgRating} icon="star" tone="default" hint={`${reviews.length} review${reviews.length === 1 ? '' : 's'}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs tabs={tabs} value={activeTab} onChange={setActiveTab} />

          {loading && <SkeletonList count={2} lines={3} />}
          {!loading && error && <ErrorState title="Couldn't load your dashboard" message={error} onRetry={load} />}

          {!loading && !error && (
            <>
              {activeTab === 'upcoming' && (
                upcoming.length === 0 ? (
                  <EmptyState
                    icon="directions_car"
                    title="No upcoming trips"
                    description="Book a ride and it will show up here with live status."
                    actionLabel="Find a ride"
                    onAction={() => navigate('/search')}
                  />
                ) : (
                  <div className="space-y-4">
                    {upcoming.map((b) => (
                      <BookingCard key={b.id} booking={b} />
                    ))}
                  </div>
                )
              )}

              {activeTab === 'past' && (
                past.length === 0 ? (
                  <EmptyState icon="history" title="No trip history yet" description="Your completed and cancelled trips will appear here." />
                ) : (
                  <div className="space-y-4">
                    {past.map((b) => (
                      <BookingCard
                        key={b.id}
                        booking={b}
                        onReview={b.status === 'COMPLETED' && !b.hasReviewed ? setReviewTarget : undefined}
                      />
                    ))}
                  </div>
                )
              )}
            </>
          )}
        </div>

        {/* Side column */}
        <div className="space-y-6">
          {/* Recommended corridors */}
          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">route</span>
              <h2 className="font-semibold text-primary">Recommended for you</h2>
            </div>
            {loading && <SkeletonList count={2} lines={1} className="space-y-2" />}
            {!loading && corridors.length === 0 && (
              <p className="text-sm text-on-surface-variant">Popular corridors will appear here as rides are published.</p>
            )}
            {!loading && corridors.map((c, i) => (
              <Link
                key={`${c.origin}-${c.destination}-${i}`}
                to={`/search?from=${encodeURIComponent(c.origin)}&to=${encodeURIComponent(c.destination)}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-brand-border bg-surface-container-low px-3 py-2.5 hover:border-primary/30 transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0 text-sm font-semibold text-on-surface">
                  <span className="truncate">{c.origin}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                  <span className="truncate">{c.destination}</span>
                </span>
                {c.startingPrice != null && (
                  <span className="text-xs text-on-surface-variant shrink-0">from {formatCurrency(c.startingPrice)}</span>
                )}
              </Link>
            ))}
            <Link to="/routes" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              Explore smart routes <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </Card>

          {/* AI assistant */}
          <Card className="bg-primary text-on-primary border-primary">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-5 h-5" />
              <h2 className="font-semibold">AI travel assistant</h2>
            </div>
            <p className="text-sm text-on-primary/80 leading-relaxed mb-4">
              Ask about routes, prices or find a ride in plain language.
            </p>
            <Link to="/assistant">
              <Button variant="lime" size="sm" className="w-full">Open assistant</Button>
            </Link>
          </Card>

          {/* Notifications dependency (documented, not faked) */}
          <Card className="space-y-2">
            <div className="flex items-center gap-2">
              <BellOff className="w-5 h-5 text-on-surface-variant" />
              <h2 className="font-semibold text-on-surface">Notifications</h2>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Booking, ride and safety alerts are delivered by the platform. The backend does not
              currently expose a REST endpoint to list notification history, so none are shown here.
            </p>
          </Card>

          {/* Safety */}
          <Card className="space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-secondary" />
              <h2 className="font-semibold text-on-surface">Safety centre</h2>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Manage emergency contacts, run an SOS and review your safety events.
            </p>
            <Link to="/account/safety">
              <Button variant="outline" size="sm" className="w-full">
                <ShieldCheck className="w-4 h-4" /> Open safety centre
              </Button>
            </Link>
          </Card>
        </div>
      </div>

      {reviewTarget && (
        <ReviewModal
          isOpen
          onClose={() => setReviewTarget(null)}
          rideId={reviewTarget.rideId}
          targetUserId={reviewTarget.ride?.driver?.id}
          targetUserName={reviewTarget.ride?.driver?.fullName}
          onSuccess={load}
        />
      )}
    </div>
  );
}
