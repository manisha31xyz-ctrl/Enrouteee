import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { rideService } from '../services/rideService';
import { reviewService } from '../services/reviewService';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Loader } from '../components/common/Loader';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { formatDate, formatTime, formatDuration, formatCurrency, extractApiError } from '../utils/formatters';
import {
  ArrowLeft, Share2, Bookmark, Star, Zap, Leaf, MapPin, Clock,
  Navigation, Users, Car, ChevronDown, ChevronUp
} from 'lucide-react';

function ReviewCard({ review }) {
  return (
    <div className="bg-surface-container-low rounded-xl p-4">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">
          {(review.author?.fullName || '?').charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-semibold text-on-surface">{review.author?.fullName}</p>
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((v) => (
              <Star
                key={v}
                className={`w-3.5 h-3.5 ${v <= review.rating ? 'fill-secondary text-secondary' : 'text-outline-variant'}`}
              />
            ))}
          </div>
        </div>
      </div>
      {review.comment && (
        <p className="text-sm text-on-surface-variant leading-relaxed">{review.comment}</p>
      )}
    </div>
  );
}

export default function RideDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [ride, setRide] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [seats, setSeats] = useState(1);
  const [showReviews, setShowReviews] = useState(false);

  useEffect(() => {
    const fetchRide = async () => {
      setLoading(true);
      setError(null);
      try {
        // TODO [SPRING BOOT]: Fetch single ride details with driver, vehicle, and preferences | GET /api/rides/{id} | request: path param id | response: RideDto
        const data = await rideService.getRideById(id);
        setRide(data);
        if (data.driver?.id) {
          try {
            // TODO [SPRING BOOT]: Get reviews for a user | GET /api/reviews/user/{userId} | request: userId | response: List<ReviewDto>
            const reviewsData = await reviewService.getUserReviews(data.driver.id);
            setReviews(Array.isArray(reviewsData) ? reviewsData : []);
          } catch {
            /* reviews not critical */
          }
        }
      } catch (err) {
        setError(extractApiError(err));
      } finally {
        setLoading(false);
      }
    };
    fetchRide();
  }, [id]);

  const handleBook = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/rides/${id}` } } });
      return;
    }
    // Multi-step checkout (seats, notes, payment) handles the actual booking request.
    navigate(`/rides/${id}/book`);
  };

  if (loading) return <Loader fullPage label="Loading ride details..." />;
  if (error) return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-16">
      <ErrorState title="Couldn't load ride" message={error} onRetry={() => window.location.reload()} />
    </div>
  );
  if (!ride) return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-16">
      <EmptyState icon="directions_car" title="Ride not found" description="This ride may no longer be available." actionLabel="Search rides" onAction={() => navigate('/search')} />
    </div>
  );

  const { origin, destination, departureTime, arrivalTime, durationMinutes, availableSeats, pricePerSeat, driver, preferences, pickupPoint, dropoffPoint, routeNotes } = ride;

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-8">
      {/* Breadcrumb nav */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <Link to="/search" className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors group">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back to results
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => { navigator.share?.({ title: `Enroute: ${origin} → ${destination}`, url: window.location.href }).catch(() => {}); }}>
            <Share2 className="w-4 h-4" />
            Share
          </Button>
          <Button variant="secondary" size="sm" aria-label="Bookmark ride">
            <Bookmark className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column */}
        <div className="lg:col-span-8 space-y-8">
          {/* Route header */}
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-3">
              {preferences?.instantBook && (
                <Badge variant="lime"><Zap className="w-3 h-3" />Instant booking</Badge>
              )}
              {availableSeats > 0 && (
                <span className="flex items-center gap-1 text-xs text-on-surface-variant font-semibold">
                  <span className="w-2 h-2 rounded-full bg-secondary" />
                  {availableSeats} seat{availableSeats !== 1 ? 's' : ''} remaining
                </span>
              )}
            </div>
            <h1 className="font-editorial text-4xl md:text-5xl font-medium text-primary tracking-tight">
              {origin} to {destination}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-2 text-sm text-on-surface-variant">
              {departureTime && (
                <span className="flex items-center gap-1 font-semibold text-on-surface">
                  <Clock className="w-4 h-4 text-secondary" />
                  {formatDate(departureTime)}
                </span>
              )}
              {durationMinutes && (
                <span className="flex items-center gap-1">
                  <Navigation className="w-4 h-4" />
                  {formatDuration(durationMinutes)} direct
                </span>
              )}
              <span className="flex items-center gap-1 text-secondary font-semibold text-xs uppercase tracking-wider">
                <Leaf className="w-4 h-4" />
                Lower CO₂ than solo
              </span>
            </div>
          </div>

          {/* Route timeline card */}
          <div className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-lg text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">alt_route</span>
                Trip Itinerary
              </h2>
            </div>
            <div className="relative pl-8 flex flex-col gap-8">
              {/* Vertical stem */}
              <div className="absolute left-[11px] top-3 bottom-3 w-0.5 bg-gradient-to-b from-primary via-secondary/40 to-primary-container opacity-40" />

              {/* Departure */}
              <div className="relative flex flex-col md:flex-row md:items-start justify-between gap-2">
                <div className="absolute -left-8 top-1 w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-primary flex items-center justify-center">
                  <span className="w-3 h-3 rounded-full bg-primary" />
                </div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-primary">{formatTime(departureTime)}</span>
                    <span className="text-xs text-on-surface-variant uppercase tracking-wider">{formatDate(departureTime)}</span>
                  </div>
                  <h3 className="font-semibold text-lg text-on-surface mt-0.5">{origin}</h3>
                  {pickupPoint && (
                    <p className="text-sm text-on-surface-variant flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {pickupPoint}
                    </p>
                  )}
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-secondary bg-secondary-container/50 px-2 py-0.5 rounded">Origin</span>
              </div>

              {/* Route note */}
              {routeNotes && (
                <div className="relative flex items-center gap-3 py-1">
                  <div className="absolute -left-8 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-surface-container-low flex items-center justify-center">
                    <Car className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <div className="bg-surface-container-low rounded-lg px-4 py-2 text-sm text-on-surface-variant w-full">
                    {routeNotes}
                  </div>
                </div>
              )}

              {/* Arrival */}
              <div className="relative flex flex-col md:flex-row md:items-start justify-between gap-2">
                <div className="absolute -left-8 top-1 w-6 h-6 rounded-full bg-surface-container-lowest border-2 border-primary-container flex items-center justify-center">
                  <span className="w-3 h-3 rounded-sm bg-primary-container" />
                </div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-primary">{formatTime(arrivalTime) || 'TBD'}</span>
                  </div>
                  <h3 className="font-semibold text-lg text-on-surface mt-0.5">{destination}</h3>
                  {dropoffPoint && (
                    <p className="text-sm text-on-surface-variant flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {dropoffPoint}
                    </p>
                  )}
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-primary-container bg-tertiary-fixed/30 px-2 py-0.5 rounded">Destination</span>
              </div>
            </div>
          </div>

          {/* Driver card */}
          {driver && (
            <div className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-card p-6">
              <h2 className="font-semibold text-lg text-primary mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-secondary">person</span>
                Your driver
              </h2>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {driver.avatarUrl ? (
                    <img src={driver.avatarUrl} alt={driver.fullName} className="w-16 h-16 rounded-2xl object-cover" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-2xl font-bold">
                      {(driver.fullName || '?').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-on-surface text-lg">{driver.fullName}</h3>
                      {driver.idVerified && (
                        <Badge variant="success">
                          <span className="material-symbols-outlined text-[13px]">verified</span>
                          Verified
                        </Badge>
                      )}
                    </div>
                    {driver.rating != null && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <Star className="w-4 h-4 fill-secondary text-secondary" />
                        <span className="font-semibold text-sm text-on-surface">{Number(driver.rating).toFixed(1)}</span>
                        {driver.totalRides != null && (
                          <span className="text-xs text-on-surface-variant">({driver.totalRides} rides)</span>
                        )}
                      </div>
                    )}
                    {driver.bio && <p className="text-sm text-on-surface-variant mt-1">{driver.bio}</p>}
                  </div>
                </div>
              </div>
              {ride.vehicle && (
                <div className="mt-4 bg-surface-container-low rounded-xl px-4 py-3 flex items-center gap-3">
                  <Car className="w-4 h-4 text-on-surface-variant" />
                  <div className="text-sm">
                    <span className="font-semibold text-on-surface">{ride.vehicle.make} {ride.vehicle.model}</span>
                    {ride.vehicle.color && <span className="text-on-surface-variant ml-2">· {ride.vehicle.color}</span>}
                    {ride.vehicle.year && <span className="text-on-surface-variant ml-2">· {ride.vehicle.year}</span>}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Ride preferences */}
          {preferences && (
            <div className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-card p-6">
              <h2 className="font-semibold text-lg text-primary mb-4">Ride preferences</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  { label: 'Smoking', allowed: preferences.smokingAllowed, icon: 'smoking_rooms' },
                  { label: 'Pets', allowed: preferences.petsAllowed, icon: 'pets' },
                ].map(({ label, allowed, icon }) => (
                  <div key={label} className="flex items-center gap-2 text-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-[18px]">{allowed ? 'check_circle' : 'cancel'}</span>
                    <span className={allowed ? 'text-secondary font-semibold' : ''}>{allowed ? '' : 'No '}{ label}</span>
                  </div>
                ))}
                {preferences.luggageSize && (
                  <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-[18px]">luggage</span>
                    <span>{preferences.luggageSize} luggage</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-card p-6">
            <button
              type="button"
              onClick={() => setShowReviews((v) => !v)}
              className="w-full flex items-center justify-between"
            >
              <h2 className="font-semibold text-lg text-primary flex items-center gap-2">
                <Star className="w-5 h-5 text-secondary" />
                Reviews about {driver?.fullName?.split(' ')[0] || 'driver'}
                {reviews.length > 0 && (
                  <span className="text-sm font-normal text-on-surface-variant ml-1">({reviews.length})</span>
                )}
              </h2>
              {showReviews ? <ChevronUp className="w-5 h-5 text-on-surface-variant" /> : <ChevronDown className="w-5 h-5 text-on-surface-variant" />}
            </button>

            {showReviews && (
              <div className="mt-4 space-y-3">
                {reviews.length === 0 ? (
                  <p className="text-sm text-on-surface-variant">No reviews yet for this driver.</p>
                ) : (
                  reviews.map((r) => <ReviewCard key={r.id} review={r} />)
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right sticky column – booking panel */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 bg-surface-container-lowest rounded-2xl border border-brand-border shadow-card p-6">
            <div className="text-center mb-5">
              <p className="text-xs text-on-surface-variant uppercase tracking-wider mb-1">Per seat</p>
              <p className="font-editorial text-5xl font-medium text-primary">{formatCurrency(pricePerSeat)}</p>
            </div>

            {/* Seat selector */}
            <div className="flex items-center justify-between bg-surface-container-low rounded-xl px-4 py-3 mb-4">
              <span className="text-sm font-semibold text-on-surface">Seats</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSeats((v) => Math.max(1, v - 1))}
                  disabled={seats <= 1}
                  className="w-8 h-8 rounded-full bg-surface-container text-on-surface flex items-center justify-center font-bold disabled:opacity-40 hover:bg-surface-container-high transition-colors"
                >
                  −
                </button>
                <span className="w-6 text-center font-bold text-primary">{seats}</span>
                <button
                  type="button"
                  onClick={() => setSeats((v) => Math.min(availableSeats, v + 1))}
                  disabled={seats >= availableSeats}
                  className="w-8 h-8 rounded-full bg-surface-container text-on-surface flex items-center justify-center font-bold disabled:opacity-40 hover:bg-surface-container-high transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            {/* Price summary */}
            <div className="border-t border-brand-border py-3 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">{formatCurrency(pricePerSeat)} × {seats}</span>
                <span className="font-bold text-primary">{formatCurrency(pricePerSeat * seats)}</span>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleBook}
              disabled={availableSeats < 1}
            >
              {availableSeats < 1 ? 'No seats available' : preferences?.instantBook ? 'Book instantly' : 'Request to book'}
            </Button>

            {preferences?.instantBook && (
              <p className="text-xs text-secondary text-center mt-3 flex items-center justify-center gap-1">
                <Zap className="w-3.5 h-3.5" />
                Instant confirmation — no waiting required
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
