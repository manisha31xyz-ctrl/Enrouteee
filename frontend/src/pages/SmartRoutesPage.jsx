import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { routeService } from '../services/routeService';
import { useFetch } from '../hooks/useFetch';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { CityInput } from '../components/common/CityInput';
import { Tabs } from '../components/common/Tabs';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { SkeletonList } from '../components/common/Skeleton';
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatDuration,
  extractApiError,
} from '../utils/formatters';
import { statusMeta, humanize } from '../utils/enums';
import { MapPin, Calendar, ArrowRight } from 'lucide-react';

const planSchema = z.object({
  origin: z.string().min(1, 'Enter a departure city'),
  destination: z.string().min(1, 'Enter a destination'),
  departureAfter: z.string().optional(),
  maxAlternatives: z.string().optional(),
});

const MAX_ALT_OPTIONS = [1, 2, 3, 4, 5].map((n) => ({
  value: String(n),
  label: `${n} ${n === 1 ? 'alternative' : 'alternatives'}`,
}));

function shortId(id) {
  return typeof id === 'string' ? id.slice(0, 8) : id;
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-surface-container-low border border-brand-border px-3 py-2">
      <div className="text-[11px] uppercase tracking-wider text-on-surface-variant">{label}</div>
      <div className="text-sm font-semibold text-on-surface mt-0.5">{value}</div>
    </div>
  );
}

function LegTimeline({ legs }) {
  return (
    <ol className="relative">
      {legs.map((leg, i) => {
        const last = i === legs.length - 1;
        const meta = leg.reliabilityCategory
          ? statusMeta('reliabilityCategory', leg.reliabilityCategory)
          : null;

        const content = (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-on-surface">
                <span className="truncate">{leg.origin || '—'}</span>
                <span className="material-symbols-outlined text-[16px] text-on-surface-variant shrink-0">
                  arrow_forward
                </span>
                <span className="truncate">{leg.destination || '—'}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatTime(leg.departureTime)} → {formatTime(leg.arrivalTime)}
                </span>
                {leg.durationMinutes != null && <span>{formatDuration(leg.durationMinutes) || '—'}</span>}
                {leg.distanceMiles != null && <span>{Number(leg.distanceMiles).toFixed(1)} mi</span>}
              </div>
              {(meta || leg.feedbackRating != null) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {meta && <Badge variant={meta.variant}>{meta.label}</Badge>}
                  {leg.feedbackRating != null && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
                      <span className="material-symbols-outlined text-[14px] text-secondary">star</span>
                      {Number(leg.feedbackRating).toFixed(1)}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="shrink-0 text-right">
              <div className="font-semibold text-primary text-sm">{formatCurrency(leg.price)}</div>
              {leg.driverId && (
                <div className="text-[11px] text-on-surface-variant mt-0.5">Driver {shortId(leg.driverId)}</div>
              )}
            </div>
          </div>
        );

        return (
          <li key={leg.rideId || i} className="relative pl-7 pb-5 last:pb-0">
            {!last && (
              <span
                className="absolute left-[6px] top-4 bottom-0 w-px bg-outline-variant"
                aria-hidden="true"
              />
            )}
            <span
              className="absolute left-0 top-2 w-3.5 h-3.5 rounded-full border-2 border-primary bg-secondary-container"
              aria-hidden="true"
            />
            {leg.rideId ? (
              <Link
                to={`/rides/${leg.rideId}`}
                className="block rounded-lg -m-1 p-1 hover:bg-surface-container-low transition-colors"
              >
                {content}
              </Link>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ol>
  );
}

function RouteOptionCard({ option, recommended }) {
  const legs = Array.isArray(option?.legs) ? option.legs : [];
  const trafficLevel = option?.trafficLevel;
  const trafficInfo = option?.trafficInfo;

  return (
    <div
      className={`rounded-2xl border shadow-card overflow-hidden bg-surface-container-lowest ${
        recommended ? 'border-primary/40 ring-1 ring-primary/10' : 'border-brand-border'
      }`}
    >
      {recommended && (
        <div className="h-1 bg-gradient-to-r from-primary via-secondary-container to-primary" aria-hidden="true" />
      )}
      <div className="p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {recommended && (
              <Badge variant="lime">
                <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                AI recommended
              </Badge>
            )}
            {option.algorithm && <Badge variant="neutral">{humanize(option.algorithm)}</Badge>}
          </div>
          {option.score != null && (
            <div className="text-right">
              <div className="font-editorial text-2xl font-medium text-primary leading-none">
                {Number(option.score).toFixed(1)}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-on-surface-variant">Score</div>
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <Stat
            label="Distance"
            value={option.totalDistanceMiles != null ? `${Number(option.totalDistanceMiles).toFixed(1)} mi` : '—'}
          />
          <Stat label="Duration" value={formatDuration(option.totalDurationMinutes) || '—'} />
          <Stat label="Total price" value={formatCurrency(option.totalPrice)} />
        </div>

        {(trafficLevel || trafficInfo) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">traffic</span>
            {trafficLevel && <Badge variant="neutral">{humanize(trafficLevel)}</Badge>}
            {trafficInfo && <span className="text-on-surface-variant">{trafficInfo}</span>}
          </div>
        )}

        {legs.length > 0 && (
          <div className="mt-5">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              {legs.length} {legs.length === 1 ? 'leg' : 'legs'}
            </div>
            <LegTimeline legs={legs} />
          </div>
        )}

        {option.scoreBreakdown && (
          <div className="mt-5 rounded-xl bg-surface-container-low border border-brand-border p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Score breakdown
            </div>
            <p className="text-xs text-on-surface leading-relaxed">{option.scoreBreakdown}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function CommonRouteRow({ route, onSelect }) {
  const query = new URLSearchParams({
    from: route.origin,
    to: route.destination,
  }).toString();

  return (
    <div className="flex items-center gap-3 rounded-xl border border-brand-border bg-surface-container-lowest p-3 hover:border-primary/30 transition-colors">
      <button
        type="button"
        onClick={() => onSelect(route)}
        className="flex-1 min-w-0 text-left"
      >
        <div className="flex items-center gap-2 font-semibold text-on-surface">
          <span className="truncate">{route.origin}</span>
          <ArrowRight className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
          <span className="truncate">{route.destination}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
          <span>
            {route.activeRideCount || 0} active ride{route.activeRideCount === 1 ? '' : 's'}
          </span>
          {route.startingPrice != null && <span>from {formatCurrency(route.startingPrice)}</span>}
          {route.averageDistanceMiles != null && (
            <span>avg {Number(route.averageDistanceMiles).toFixed(1)} mi</span>
          )}
        </div>
      </button>
      <Link
        to={`/search?${query}`}
        className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
      >
        Search
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}

function HotspotCard({ hotspot }) {
  const members = Array.isArray(hotspot.memberLocations) ? hotspot.memberLocations : [];

  return (
    <div className="rounded-xl border border-brand-border bg-surface-container-lowest p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-secondary">location_on</span>
          <span className="font-semibold text-on-surface truncate">
            {hotspot.label || 'Unnamed hotspot'}
          </span>
        </div>
        <Badge variant="lime">{hotspot.rideCount || 0} rides</Badge>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
        <span>
          {Number(hotspot.centroidLat).toFixed(4)}, {Number(hotspot.centroidLng).toFixed(4)}
        </span>
        <span>
          {members.length} pickup point{members.length === 1 ? '' : 's'}
        </span>
      </div>
      {members.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {members.slice(0, 4).map((m, i) => (
            <span
              key={i}
              className="text-[11px] px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant"
            >
              {m}
            </span>
          ))}
          {members.length > 4 && (
            <span className="text-[11px] px-2 py-0.5 text-on-surface-variant">
              +{members.length - 4} more
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default function SmartRoutesPage() {
  const planSectionRef = useRef(null);
  const lastPayloadRef = useRef(null);

  const [planResult, setPlanResult] = useState(null);
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState(null);
  const [activeTab, setActiveTab] = useState('common');

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm({
    resolver: zodResolver(planSchema),
    defaultValues: { origin: '', destination: '', departureAfter: '', maxAlternatives: '' },
  });

  const {
    data: commonRoutes,
    loading: loadingCommon,
    error: commonError,
    isEmpty: commonEmpty,
    refetch: refetchCommon,
  } = useFetch(() => routeService.getCommonRoutes(10), []);

  const {
    data: hotspots,
    loading: loadingHotspots,
    error: hotspotsError,
    isEmpty: hotspotsEmpty,
    refetch: refetchHotspots,
  } = useFetch(() => routeService.getHotspots(10), []);

  const runPlan = async (payload) => {
    setPlanning(true);
    setPlanError(null);
    try {
      const result = await routeService.plan(payload);
      setPlanResult(result);
    } catch (err) {
      const message = extractApiError(err, 'Could not plan a route. Please try again.');
      setPlanError(message);
      toast.error(message);
    } finally {
      setPlanning(false);
    }
  };

  const onSubmit = (data) => {
    const payload = {
      origin: data.origin.trim(),
      destination: data.destination.trim(),
    };
    if (data.departureAfter) payload.departureAfter = new Date(data.departureAfter).toISOString();
    if (data.maxAlternatives) payload.maxAlternatives = Number(data.maxAlternatives);
    lastPayloadRef.current = payload;
    runPlan(payload);
  };

  const applyCommonRoute = (route) => {
    setValue('origin', route.origin, { shouldValidate: true });
    setValue('destination', route.destination, { shouldValidate: true });
    planSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast.success(`Loaded ${route.origin} → ${route.destination} into the planner.`);
  };

  const options = planResult
    ? [
        ...(planResult.recommended ? [planResult.recommended] : []),
        ...(planResult.alternatives || []),
      ]
    : [];

  const tabs = [
    {
      id: 'common',
      label: 'Popular routes',
      icon: 'trending_up',
      count: commonRoutes?.length ?? 0,
    },
    {
      id: 'hotspots',
      label: 'Pickup hotspots',
      icon: 'location_on',
      count: hotspots?.length ?? 0,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-10">
        <PageHeader
          title="Smart routes"
          eyebrow="AI route planner"
          icon="route"
          description="Ask the Enroute route optimizer for the best journey between two cities. It ranks multi-leg routes by an explainable score and surfaces alternatives, popular corridors and pickup hotspots."
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Planner */}
          <div className="lg:col-span-1" ref={planSectionRef}>
            <Card padding="p-5 md:p-6" className="lg:sticky lg:top-6">
              <h2 className="font-editorial text-2xl font-medium text-primary mb-1">Plan a route</h2>
              <p className="text-sm text-on-surface-variant mb-5">
                All routes are computed by the backend.
              </p>
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <CityInput
                  label="From"
                  placeholder="Departure city"
                  icon={<MapPin className="w-4 h-4" />}
                  error={errors.origin?.message}
                  {...register('origin')}
                />
                <CityInput
                  label="To"
                  placeholder="Destination city"
                  icon={<MapPin className="w-4 h-4" />}
                  error={errors.destination?.message}
                  {...register('destination')}
                />
                <Input
                  label="Depart after"
                  type="datetime-local"
                  icon={<Calendar className="w-4 h-4" />}
                  hint="Optional"
                  {...register('departureAfter')}
                />
                <Select
                  label="Alternatives"
                  placeholder="Up to 3 (default)"
                  options={MAX_ALT_OPTIONS}
                  {...register('maxAlternatives')}
                />
                <Button type="submit" variant="primary" size="lg" className="w-full" loading={planning}>
                  <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                  Recommend routes
                </Button>
              </form>
            </Card>
          </div>

          {/* Results */}
          <div className="lg:col-span-2 space-y-5">
            {!planResult && !planning && !planError && (
              <EmptyState
                icon="route"
                title="Plan your first smart route"
                description="Enter a departure and destination city to get an AI-ranked route with alternatives and an explainable score."
              />
            )}

            {planning && <SkeletonList count={2} lines={4} />}

            {!planning && planError && (
              <ErrorState
                title="Couldn't plan a route"
                message={planError}
                onRetry={() => lastPayloadRef.current && runPlan(lastPayloadRef.current)}
              />
            )}

            {!planning && !planError && planResult && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-on-surface min-w-0">
                    <span className="material-symbols-outlined text-secondary text-[18px]">route</span>
                    <span className="truncate">{planResult.origin}</span>
                    <ArrowRight className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <span className="truncate">{planResult.destination}</span>
                  </div>
                  {planResult.generatedAt && (
                    <span className="text-xs text-on-surface-variant">
                      Generated {formatDate(planResult.generatedAt)} · {formatTime(planResult.generatedAt)}
                    </span>
                  )}
                </div>

                {options.length === 0 ? (
                  <EmptyState
                    icon="route"
                    title="No routes found"
                    description="The optimizer couldn't find any route for this pair. Try different cities or a later departure time."
                  />
                ) : (
                  <div className="space-y-5">
                    {planResult.recommended && (
                      <RouteOptionCard option={planResult.recommended} recommended />
                    )}
                    {(planResult.alternatives || []).map((alt, i) => (
                      <RouteOptionCard key={i} option={alt} recommended={alt.recommended === true} />
                    ))}
                  </div>
                )}

                {(planResult.explanation || planResult.dataQuality) && (
                  <Card padding="p-4 md:p-5" className="bg-surface-container-low">
                    <div className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-secondary">info</span>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-on-surface">How this was calculated</h3>
                        {planResult.explanation && (
                          <p className="text-sm text-on-surface-variant leading-relaxed mt-1">
                            {planResult.explanation}
                          </p>
                        )}
                        {planResult.dataQuality && (
                          <div className="mt-2">
                            <Badge variant="neutral">
                              Data quality: {humanize(planResult.dataQuality)}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>

        {/* Explore: popular routes + hotspots */}
        <section className="mt-12">
          <div className="mb-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary mb-2">
              <span className="material-symbols-outlined text-[15px]">public</span>
              Explore the network
            </div>
            <h2 className="font-editorial text-3xl font-medium text-primary tracking-tight">
              Where people travel
            </h2>
          </div>

          <Tabs tabs={tabs} value={activeTab} onChange={setActiveTab} className="mb-5" />

          {activeTab === 'common' && (
            <>
              {loadingCommon && <SkeletonList count={3} lines={2} />}
              {!loadingCommon && commonError && (
                <ErrorState
                  title="Couldn't load popular routes"
                  message={commonError}
                  onRetry={refetchCommon}
                />
              )}
              {!loadingCommon && !commonError && commonEmpty && (
                <EmptyState
                  icon="trending_up"
                  title="No popular routes yet"
                  description="Frequently travelled corridors will appear here once rides are published."
                />
              )}
              {!loadingCommon && !commonError && !commonEmpty && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(commonRoutes || []).map((route, i) => (
                    <CommonRouteRow key={`${route.origin}-${route.destination}-${i}`} route={route} onSelect={applyCommonRoute} />
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'hotspots' && (
            <>
              {loadingHotspots && <SkeletonList count={3} lines={2} />}
              {!loadingHotspots && hotspotsError && (
                <ErrorState
                  title="Couldn't load hotspots"
                  message={hotspotsError}
                  onRetry={refetchHotspots}
                />
              )}
              {!loadingHotspots && !hotspotsError && hotspotsEmpty && (
                <EmptyState
                  icon="location_on"
                  title="No hotspots detected yet"
                  description="Clustered pickup hotspots will appear here as more rides are published."
                />
              )}
              {!loadingHotspots && !hotspotsError && !hotspotsEmpty && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(hotspots || []).map((hotspot, i) => (
                    <HotspotCard key={`${hotspot.label}-${i}`} hotspot={hotspot} />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
