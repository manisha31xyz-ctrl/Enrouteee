import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { rideService } from '../../services/rideService';
import { bookingService } from '../../services/bookingService';
import { reviewService } from '../../services/reviewService';
import { reliabilityService } from '../../services/reliabilityService';
import { driverService } from '../../services/driverService';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { MyRideCard } from '../../components/bookings/BookingCard';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { extractApiError, formatCurrency } from '../../utils/formatters';
import { statusMeta } from '../../utils/enums';
import { Plus, Gauge, BadgeCheck, Star, ArrowRight, Wallet } from 'lucide-react';

/**
 * Driver dashboard — published rides, booking requests, reliability, reviews and
 * verification status. All scores/earnings are derived from backend responses.
 */
export default function DriverDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [rides, setRides] = useState([]);
  const [reliability, setReliability] = useState(null);
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      // TODO [SPRING BOOT]: Rides created by the authenticated driver, with nested bookings | GET /api/rides/my | response: List<RideDto>
      const ridesData = await rideService.getMyRides().catch(() => []);
      setRides(Array.isArray(ridesData) ? ridesData : []);

      // TODO [SPRING BOOT]: My reliability score | GET /api/ai/reliability/me | response: ReliabilityDto
      reliabilityService.getMyReliability().then(setReliability).catch(() => {});
      // TODO [SPRING BOOT]: My driver verification profile | GET /api/drivers/me | response: DriverProfileDto
      driverService.getMyProfile().then(setProfile).catch(() => {});
      if (user?.id) {
        reviewService.getUserReviews(user.id)
          .then((d) => setReviews(Array.isArray(d) ? d : []))
          .catch(() => {});
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  const handleAccept = async (booking) => {
    try {
      // TODO [SPRING BOOT]: Accept booking | PATCH /api/bookings/{id}/accept | response: BookingDto
      await bookingService.acceptBooking(booking.id);
      toast.success('Booking accepted.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleReject = async (booking) => {
    try {
      // TODO [SPRING BOOT]: Reject booking | PATCH /api/bookings/{id}/reject | response: BookingDto
      await bookingService.rejectBooking(booking.id);
      toast.success('Booking rejected.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleCancel = async (ride) => {
    if (!window.confirm(`Cancel your ride from ${ride.origin} to ${ride.destination}?`)) return;
    try {
      await rideService.deleteRide(ride.id);
      toast.success('Ride cancelled.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const now = new Date();
  const activeRides = rides.filter((r) => r.status === 'SCHEDULED' && (!r.departureTime || new Date(r.departureTime) > now));
  const pastRides = rides.filter((r) => r.status === 'COMPLETED' || (r.departureTime && new Date(r.departureTime) <= now));
  const pendingCount = rides.reduce(
    (sum, r) => sum + (r.bookings || []).filter((b) => b.status === 'PENDING').length,
    0
  );
  // Estimated earnings = sum of confirmed/completed booking totals (backend-provided totals).
  const earnings = rides.reduce(
    (sum, r) => sum + (r.bookings || [])
      .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
      .reduce((s, b) => s + (Number(b.totalPrice) || 0), 0),
    0
  );

  const verification = profile?.verificationStatus
    ? statusMeta('verificationStatus', profile.verificationStatus)
    : null;

  return (
    <div>
      <PageHeader
        title="Driver dashboard"
        eyebrow="Your rides at a glance"
        icon="dashboard"
        description="Manage published rides, booking requests, reliability and verification."
        actions={
          <>
            <Link to="/account/driver/verification">
              <Button variant="secondary"><BadgeCheck className="w-4 h-4" />Verification</Button>
            </Link>
            <Link to="/offer">
              <Button variant="primary"><Plus className="w-4 h-4" />Offer a ride</Button>
            </Link>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Active rides" value={activeRides.length} icon="directions_car" tone="lime" />
        <StatCard label="Pending requests" value={pendingCount} icon="pending_actions" tone="warning" />
        <StatCard
          label="Reliability"
          value={reliability?.score != null ? Number(reliability.score).toFixed(1) : '—'}
          icon="verified" tone="success"
          hint={reliability?.category ? statusMeta('reliabilityCategory', reliability.category).label : undefined}
        />
        <StatCard label="Est. earnings" value={formatCurrency(earnings)} icon="payments" tone="default" hint="From confirmed & completed bookings" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Published rides */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-editorial text-2xl font-medium text-primary">Published rides</h2>
            <Link to="/account/my-rides" className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1">
              Manage all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading && <SkeletonList count={2} lines={3} />}
          {!loading && error && <ErrorState title="Couldn't load your rides" message={error} onRetry={load} />}
          {!loading && !error && rides.length === 0 && (
            <EmptyState
              icon="add_road"
              title="No rides published yet"
              description="Publish your first ride to start receiving booking requests."
              actionLabel="Offer a ride"
              onAction={() => navigate('/offer')}
            />
          )}
          {!loading && !error && activeRides.length > 0 && (
            <div className="space-y-4">
              {activeRides.map((ride) => (
                <MyRideCard
                  key={ride.id}
                  ride={ride}
                  onEdit={(r) => navigate(`/rides/${r.id}/edit`)}
                  onCancel={handleCancel}
                  onAccept={handleAccept}
                  onReject={handleReject}
                />
              ))}
            </div>
          )}
          {!loading && !error && activeRides.length === 0 && pastRides.length > 0 && (
            <EmptyState icon="history" title="No active rides" description="Your past rides are available under My rides." actionLabel="My rides" onAction={() => navigate('/account/my-rides')} />
          )}
        </div>

        {/* Side column */}
        <div className="space-y-6">
          {/* Reliability */}
          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <Gauge className="w-5 h-5 text-secondary" />
              <h2 className="font-semibold text-primary">Reliability</h2>
            </div>
            {reliability ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-editorial text-3xl font-medium text-primary">
                    {Number(reliability.score).toFixed(1)}
                  </span>
                  {reliability.category && (
                    <Badge variant={statusMeta('reliabilityCategory', reliability.category).variant}>
                      {statusMeta('reliabilityCategory', reliability.category).label}
                    </Badge>
                  )}
                </div>
                <ProgressBar value={Number(reliability.score)} tone="lime" />
                <Link to="/account/reliability" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                  View full assessment <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            ) : (
              <p className="text-sm text-on-surface-variant">Complete rides to build a reliability score.</p>
            )}
          </Card>

          {/* Verification */}
          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-secondary" />
              <h2 className="font-semibold text-primary">Verification</h2>
            </div>
            {profile ? (
              <>
                <div className="flex items-center gap-2">
                  {verification && <Badge variant={verification.variant}>{verification.label}</Badge>}
                  {profile.trusted && <Badge variant="lime">Trusted driver</Badge>}
                </div>
                {profile.rejectionReason && (
                  <p className="text-xs text-error leading-relaxed">{profile.rejectionReason}</p>
                )}
              </>
            ) : (
              <p className="text-sm text-on-surface-variant">No verification profile yet.</p>
            )}
            <Link to="/account/driver/verification">
              <Button variant="outline" size="sm" className="w-full"><BadgeCheck className="w-4 h-4" />Manage verification</Button>
            </Link>
          </Card>

          {/* Reviews */}
          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-secondary" />
              <h2 className="font-semibold text-primary">Recent reviews</h2>
            </div>
            {reviews.length === 0 ? (
              <p className="text-sm text-on-surface-variant">No reviews yet — they appear after completed rides.</p>
            ) : (
              <div className="space-y-2">
                {reviews.slice(0, 3).map((r) => (
                  <div key={r.id} className="rounded-xl bg-surface-container-low px-3 py-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <Star key={v} className={`w-3.5 h-3.5 ${v <= r.rating ? 'fill-secondary text-secondary' : 'text-outline-variant'}`} />
                      ))}
                    </div>
                    {r.comment && <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
