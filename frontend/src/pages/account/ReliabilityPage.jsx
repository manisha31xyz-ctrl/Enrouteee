import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { reliabilityService } from '../../services/reliabilityService';
import { rideService } from '../../services/rideService';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList, SkeletonCard } from '../../components/common/Skeleton';
import { extractApiError, formatDate, formatTime } from '../../utils/formatters';
import { statusMeta } from '../../utils/enums';
import { Gauge, ShieldCheck, Sparkles, Info, Ban, CalendarClock, ArrowRight } from 'lucide-react';

/**
 * Driver reliability & compensation. Every score, category, factor and explanation
 * is produced by the backend model — the frontend only renders it.
 */
export default function ReliabilityPage() {
  const { user } = useAuth();
  const [reliability, setReliability] = useState(null);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      // TODO [SPRING BOOT]: My reliability score | GET /api/ai/reliability/me | response: ReliabilityDto
      const reliabilityData = await reliabilityService.getMyReliability();
      setReliability(reliabilityData);
      // TODO [SPRING BOOT]: My published rides (for completion/cancellation stats) | GET /api/rides/my | response: List<RideDto>
      const ridesData = await rideService.getMyRides().catch(() => []);
      setRides(Array.isArray(ridesData) ? ridesData : []);
    } catch (err) {
      setError(extractApiError(err, 'Could not load your reliability assessment.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  if (loading) {
    return (
      <div>
        <PageHeader title="Reliability & compensation" eyebrow="Driver trust" icon="verified" />
        <SkeletonCard lines={4} className="mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <SkeletonCard lines={1} />
          <SkeletonCard lines={1} />
          <SkeletonCard lines={1} />
          <SkeletonCard lines={1} />
        </div>
        <SkeletonList count={2} lines={2} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Reliability & compensation" eyebrow="Driver trust" icon="verified" />
        <ErrorState title="Couldn't load your reliability" message={error} onRetry={load} />
      </div>
    );
  }

  const category = reliability?.category ? statusMeta('reliabilityCategory', reliability.category) : null;
  const completed = rides.filter((r) => r.status === 'COMPLETED').length;
  const cancelled = rides.filter((r) => r.status === 'CANCELLED').length;
  const active = rides.filter((r) => r.status === 'SCHEDULED' || r.status === 'IN_PROGRESS').length;
  const decided = completed + cancelled;
  const completionRate = decided > 0 ? Math.round((completed / decided) * 100) : null;
  const cancelledRides = rides
    .filter((r) => r.status === 'CANCELLED')
    .sort((a, b) => new Date(b.departureTime || 0) - new Date(a.departureTime || 0));

  return (
    <div>
      <PageHeader
        title="Reliability & compensation"
        eyebrow="Driver trust"
        icon="verified"
        description="Your reliability score, ride completion history and compensation information."
        actions={
          <Link to="/account/driver/dashboard">
            <Button variant="secondary"><ArrowRight className="w-4 h-4" />Driver dashboard</Button>
          </Link>
        }
      />

      {/* Reliability score */}
      <Card className="mb-6">
        {!reliability ? (
          <EmptyState
            icon="insights"
            title="No reliability score yet"
            description="Complete a few rides and the platform will compute an explainable reliability score for you."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col items-center justify-center text-center md:border-r border-brand-border md:pr-6">
              <div className="flex items-center gap-2 text-on-surface-variant mb-2">
                <Gauge className="w-5 h-5 text-secondary" />
                <span className="text-xs font-semibold uppercase tracking-wider">Reliability score</span>
              </div>
              <p className="font-editorial text-5xl font-medium text-primary leading-none">
                {Number(reliability.score).toFixed(1)}
              </p>
              {category && (
                <Badge variant={category.variant} className="mt-3">
                  <ShieldCheck className="w-3 h-3" />
                  {category.label}
                </Badge>
              )}
              <p className="text-xs text-on-surface-variant mt-3">
                Based on {reliability.sampleSize} ride{reliability.sampleSize === 1 ? '' : 's'}
              </p>
              <ProgressBar value={Number(reliability.score)} tone="lime" className="w-full mt-4" />
            </div>

            <div className="md:col-span-2 space-y-4">
              {reliability.factors?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-2">
                    Contributing factors
                  </p>
                  <ul className="space-y-1.5">
                    {reliability.factors.map((factor, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-on-surface">
                        <span className="material-symbols-outlined text-[18px] text-secondary mt-0.5" aria-hidden="true">
                          check_circle
                        </span>
                        {factor}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(reliability.explanation || reliability.method) && (
                <div className="rounded-xl bg-brand-pill/60 border border-brand-border px-4 py-3">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Sparkles className="w-4 h-4 text-secondary" />
                    <span className="text-xs font-semibold text-on-surface">AI-generated assessment</span>
                  </div>
                  {reliability.explanation && (
                    <p className="text-sm text-on-surface-variant leading-relaxed">{reliability.explanation}</p>
                  )}
                  {reliability.method && (
                    <p className="text-xs text-outline mt-2">Method: {reliability.method}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Completion statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Completed rides" value={completed} icon="check_circle" tone="success" />
        <StatCard label="Active rides" value={active} icon="directions_car" tone="lime" />
        <StatCard label="Cancelled rides" value={cancelled} icon="cancel" tone={cancelled > 0 ? 'warning' : 'default'} />
        <StatCard
          label="Completion rate"
          value={completionRate != null ? `${completionRate}%` : '—'}
          icon="trending_up"
          tone="default"
          hint={decided > 0 ? `${completed} of ${decided} decided rides` : 'No decided rides yet'}
        />
      </div>

      {/* Compensation */}
      <Card className="mb-8">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-pill text-primary flex items-center justify-center shrink-0">
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-editorial text-2xl font-medium text-primary">Compensation</h2>
            <p className="text-sm text-on-surface-variant mt-1 leading-relaxed max-w-3xl">
              When a ride is cancelled, the platform records any compensation owed to the affected
              party and applies the published cancellation policy. Compensation records are held in
              the platform ledger and are currently surfaced only to administrators through the admin
              console — there is no driver/passenger-facing listing endpoint yet, so no figures are
              shown here. Compensation amounts and statuses are always produced by the backend and are
              never estimated by this interface.
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              <Badge variant="neutral">Backend-controlled</Badge>
              <Badge variant="neutral">No automatic transfers</Badge>
            </div>
          </div>
        </div>
      </Card>

      {/* Cancellation history */}
      <h2 className="font-editorial text-2xl font-medium text-primary mb-4">Cancellation history</h2>
      {cancelledRides.length === 0 ? (
        <EmptyState
          icon="check_circle"
          title="No cancelled rides"
          description="Rides you cancel will be listed here with their departure details."
        />
      ) : (
        <div className="space-y-3">
          {cancelledRides.map((ride) => (
            <Card key={ride.id} padding="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-error-container text-on-error-container flex items-center justify-center shrink-0">
                  <Ban className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">
                    {ride.origin} → {ride.destination}
                  </p>
                  <p className="text-xs text-on-surface-variant flex items-center gap-1.5 mt-0.5">
                    <CalendarClock className="w-3.5 h-3.5" />
                    {formatDate(ride.departureTime)} · {formatTime(ride.departureTime)}
                  </p>
                </div>
                <Badge variant={statusMeta('rideStatus', ride.status).variant}>
                  {statusMeta('rideStatus', ride.status).label}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
