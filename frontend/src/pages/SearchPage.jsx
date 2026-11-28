import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { rideService } from '../services/rideService';
import { RideCard } from '../components/rides/RideCard';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { CityInput } from '../components/common/CityInput';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { RideCardSkeleton } from '../components/common/Loader';
import { extractApiError } from '../utils/formatters';
import { MapPin, Calendar, Users, SlidersHorizontal, X, Zap, Clock, ShieldCheck } from 'lucide-react';

const searchSchema = z.object({
  from: z.string().min(1, 'Enter a departure city'),
  to: z.string().min(1, 'Enter a destination'),
  date: z.string().optional(),
  seats: z.string().optional(),
});

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filterInstant, setFilterInstant] = useState(false);
  const [filterWomen, setFilterWomen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState(searchParams.get('sort') || 'departureTime,asc');

  // Sort options map directly to backend `sort` values (property,direction).
  const SORT_OPTIONS = [
    { value: 'departureTime,asc', label: 'Departure — soonest' },
    { value: 'departureTime,desc', label: 'Departure — latest' },
    { value: 'price,asc', label: 'Price — lowest' },
    { value: 'price,desc', label: 'Price — highest' },
    { value: 'createdAt,desc', label: 'Recently published' },
  ];

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      from: searchParams.get('from') || '',
      to: searchParams.get('to') || '',
      date: searchParams.get('date') || '',
      seats: searchParams.get('seats') || '1',
    },
  });

  const fetchRides = async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      // TODO [SPRING BOOT]: Search rides by origin, destination, date, and minimum available seats | GET /api/rides | request: { from, to, date, seats, instantBook } | response: List<RideDto>
      const result = await rideService.searchRides({
        from: searchParams.get('from'),
        to: searchParams.get('to'),
        date: searchParams.get('date'),
        seats: searchParams.get('seats'),
        sort,
        ...params,
      });
      setRides(Array.isArray(result) ? result : result?.content || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('from') && searchParams.get('to')) {
      fetchRides();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString(), sort]);

  const onSearch = (data) => {
    setSearchParams({
      from: data.from,
      to: data.to,
      ...(data.date ? { date: data.date } : {}),
      seats: data.seats || '1',
    });
  };

  const filteredRides = rides.filter((r) => {
    if (filterInstant && !r.preferences?.instantBook) return false;
    if (filterWomen && !r.preferences?.womenOnly) return false;
    return true;
  });

  const hasSearched = searchParams.get('from') && searchParams.get('to');

  return (
    <div className="min-h-screen bg-background">
      {/* Page header */}
      <div className="bg-surface-container-lowest border-b border-brand-border">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-8">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
            <span className="material-symbols-outlined text-[15px]">share_location</span>
            <span>Find a shared ride</span>
          </div>
          <h1 className="font-editorial text-4xl md:text-5xl font-medium text-primary tracking-tight mb-1">
            Find your way.
          </h1>
          <p className="text-base text-on-surface-variant">Good company. A lighter footprint.</p>

          {/* Search form */}
          <form
            onSubmit={handleSubmit(onSearch)}
            noValidate
            className="mt-6 bg-surface-container-low rounded-2xl p-4 md:p-6 shadow-subtle border border-brand-border/50"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-3">
                <CityInput
                  label="From"
                  placeholder="Departure city"
                  icon={<MapPin className="w-4 h-4" />}
                  error={errors.from?.message}
                  {...register('from')}
                />
              </div>
              <div className="md:col-span-3">
                <CityInput
                  label="To"
                  placeholder="Destination city"
                  icon={<MapPin className="w-4 h-4" />}
                  error={errors.to?.message}
                  {...register('to')}
                />
              </div>
              <div className="md:col-span-3">
                <Input
                  label="Date"
                  type="date"
                  icon={<Calendar className="w-4 h-4" />}
                  {...register('date')}
                />
              </div>
              <div className="md:col-span-1">
                <Input
                  label="Seats"
                  type="number"
                  min={1}
                  max={8}
                  icon={<Users className="w-4 h-4" />}
                  {...register('seats')}
                />
              </div>
              <div className="md:col-span-2">
                <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
                  Search
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-8">
        {hasSearched && (
          <>
            {/* Filter bar */}
            <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setFilterInstant(false)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-subtle ${
                    !filterInstant
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container border border-brand-border'
                  }`}
                >
                  All rides
                  {!loading && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${!filterInstant ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container text-on-surface-variant'}`}>
                      {rides.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterInstant(true)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-subtle ${
                    filterInstant
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container border border-brand-border'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Instant book
                </button>
                <button
                  type="button"
                  onClick={() => setFilterWomen((v) => !v)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-subtle ${
                    filterWomen
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container border border-brand-border'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Women only
                </button>
              </div>
              <div className="flex items-center gap-3">
                {!loading && !error && (
                  <span className="text-sm text-on-surface-variant">
                    {filteredRides.length} ride{filteredRides.length !== 1 ? 's' : ''} found
                  </span>
                )}
                <label className="flex items-center gap-2">
                  <span className="sr-only">Sort rides</span>
                  <span className="text-sm text-on-surface-variant hidden sm:inline">Sort</span>
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="rounded-full bg-surface-container-lowest border border-brand-border px-3 py-2 text-sm font-semibold text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  >
                    {SORT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* States */}
            {loading && (
              <div className="space-y-4">
                {[1, 2, 3].map((k) => <RideCardSkeleton key={k} />)}
              </div>
            )}

            {!loading && error && (
              <ErrorState
                title="Couldn't load rides"
                message={error}
                onRetry={fetchRides}
              />
            )}

            {!loading && !error && filteredRides.length === 0 && (
              <EmptyState
                icon="directions_car"
                title="No rides found"
                description="There are no available rides matching your search. Try different dates or cities, or be the first to offer a ride on this route."
                actionLabel="Offer a ride"
                onAction={() => navigate('/offer')}
              />
            )}

            {!loading && !error && filteredRides.length > 0 && (
              <div className="space-y-4">
                {filteredRides.map((ride) => (
                  <RideCard key={ride.id} ride={ride} />
                ))}
              </div>
            )}
          </>
        )}

        {!hasSearched && (
          <div className="text-center py-24">
            <div className="w-20 h-20 rounded-3xl bg-brand-pill flex items-center justify-center mx-auto mb-6">
              <span className="material-symbols-outlined text-4xl text-primary">search</span>
            </div>
            <h2 className="font-editorial text-3xl font-medium text-primary mb-2">
              Search for a ride
            </h2>
            <p className="text-on-surface-variant max-w-md mx-auto">
              Enter your departure and destination cities above to find available carpool rides.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
