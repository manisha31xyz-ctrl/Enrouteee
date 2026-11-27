import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { rideService } from '../services/rideService';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { CityInput } from '../components/common/CityInput';
import { EmptyState } from '../components/common/EmptyState';
import { Loader } from '../components/common/Loader';
import { extractApiError, formatCurrency } from '../utils/formatters';
import { MapPin, Calendar, Users, ArrowRight, Leaf, Star, Shield, Zap } from 'lucide-react';

const HOW_IT_WORKS_STEPS = [
  {
    icon: 'search',
    title: 'Search a ride',
    description: 'Enter your departure city, destination, and date. Find rides published by verified drivers going your way.',
  },
  {
    icon: 'handshake',
    title: 'Book instantly or request',
    description: 'Instant-book rides get confirmed immediately. For request-only rides, the driver reviews and accepts.',
  },
  {
    icon: 'directions_car',
    title: 'Travel together',
    description: 'Meet at the agreed pickup point, share the journey, and split the costs. Leave a review after.',
  },
];

const TRUST_POINTS = [
  { icon: <Shield className="w-6 h-6" />, label: 'Verified profiles', desc: 'Drivers and passengers verify their identity and phone number.' },
  { icon: <Star className="w-6 h-6" />, label: 'Real reviews', desc: 'Ratings and reviews from genuine past riders.' },
  { icon: <Leaf className="w-6 h-6" />, label: 'Eco-friendly travel', desc: 'Sharing rides reduces per-person CO₂ emissions significantly.' },
  { icon: <Zap className="w-6 h-6" />, label: 'Instant booking', desc: 'Many rides allow instant confirmation — no waiting for approval.' },
];

function PopularRouteCard({ route }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate(`/search?from=${encodeURIComponent(route.origin)}&to=${encodeURIComponent(route.destination)}`)}
      className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-subtle hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 p-5 text-left w-full"
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="font-semibold text-on-surface">{route.origin}</span>
        <ArrowRight className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
        <span className="font-semibold text-on-surface">{route.destination}</span>
      </div>
      {route.startingPrice != null && (
        <p className="text-sm text-secondary font-semibold">From {formatCurrency(route.startingPrice)}</p>
      )}
      {route.activeCount != null && (
        <p className="text-xs text-on-surface-variant mt-0.5">{route.activeCount} active rides</p>
      )}
    </button>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [popularRoutes, setPopularRoutes] = useState([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);

  // Search form state
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState('');
  const [seats, setSeats] = useState('1');

  useEffect(() => {
    rideService.getPopularRoutes()
      .then((data) => setPopularRoutes(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoadingRoutes(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!from || !to) {
      toast.error('Please enter both departure and destination cities.');
      return;
    }
    const params = new URLSearchParams({ from, to, seats });
    if (date) params.set('date', date);
    navigate(`/search?${params.toString()}`);
  };

  return (
    <div className="flex-1">
      {/* Hero section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary-container to-tertiary-container min-h-[70vh] flex items-center">
        {/* Ambient glows */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-secondary-container/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-tertiary-fixed/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-20 relative z-10 w-full">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 bg-secondary-container/20 text-secondary-container border border-secondary-container/30 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-6">
              <Leaf className="w-3 h-3" />
              Sustainable travel · Shared journeys
            </div>
            <h1 className="font-editorial text-5xl md:text-6xl lg:text-7xl font-medium text-on-primary leading-tight tracking-tight mb-4">
              Your journey,<br />shared.
            </h1>
            <p className="text-lg text-on-primary-container leading-relaxed mb-10">
              Connect with verified drivers and passengers for intercity and commuter carpooling. Travel smarter, spend less, and reduce your carbon footprint.
            </p>

            {/* Search card */}
            <form
              onSubmit={handleSearch}
              className="bg-surface-container-lowest/95 backdrop-blur-sm rounded-3xl border border-brand-border shadow-modal p-6 md:p-7"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <CityInput
                  placeholder="Leaving from..."
                  aria-label="Departure city"
                  icon={<MapPin className="w-4 h-4" />}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
                <CityInput
                  placeholder="Going to..."
                  aria-label="Destination city"
                  icon={<MapPin className="w-4 h-4 text-secondary" />}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant pointer-events-none z-10" />
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl bg-surface-container-low border border-brand-border text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>
                <div className="relative">
                  <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant pointer-events-none z-10" />
                  <select
                    aria-label="Number of passengers"
                    value={seats}
                    onChange={(e) => setSeats(e.target.value)}
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl bg-surface-container-low border border-brand-border text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 appearance-none"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n} passenger{n > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
              </div>
              <Button type="submit" variant="primary" size="lg" className="w-full">
                <span className="material-symbols-outlined text-[20px]">search</span>
                Find a ride
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 bg-background">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary mb-3">
              <span className="material-symbols-outlined text-[15px]">route</span>
              How it works
            </div>
            <h2 className="font-editorial text-4xl md:text-5xl font-medium text-primary tracking-tight">
              Three simple steps
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS_STEPS.map((step, i) => (
              <div key={step.title} className="relative">
                {i < HOW_IT_WORKS_STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-10 left-full w-8 -translate-x-1/2 h-px border-t-2 border-dashed border-outline-variant z-0" />
                )}
                <div className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-card p-6 relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-brand-pill flex items-center justify-center mb-5">
                    <span className="material-symbols-outlined text-primary text-2xl">{step.icon}</span>
                  </div>
                  <div className="absolute top-4 right-5 text-5xl font-editorial font-medium text-surface-container-highest select-none">
                    {i + 1}
                  </div>
                  <h3 className="font-semibold text-lg text-primary mb-2">{step.title}</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular routes */}
      <section className="py-20 bg-surface-container-low">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12">
          <div className="flex items-end justify-between mb-10">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary mb-2">
                <span className="material-symbols-outlined text-[15px]">trending_up</span>
                Popular routes
              </div>
              <h2 className="font-editorial text-4xl font-medium text-primary tracking-tight">
                Where people are going
              </h2>
            </div>
            <Link to="/search" className="hidden sm:flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              Browse all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingRoutes && <Loader />}
          {!loadingRoutes && popularRoutes.length === 0 && (
            <EmptyState
              icon="route"
              title="No popular routes yet"
              description="Publish rides to see trending routes here."
            />
          )}
          {!loadingRoutes && popularRoutes.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {popularRoutes.map((route, i) => (
                <PopularRouteCard key={`${route.origin}-${route.destination}-${i}`} route={route} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trust section */}
      <section className="py-20 bg-background">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary mb-3">
              <span className="material-symbols-outlined text-[15px]">verified_user</span>
              Built on trust
            </div>
            <h2 className="font-editorial text-4xl md:text-5xl font-medium text-primary tracking-tight">
              Safe and reliable carpooling
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TRUST_POINTS.map(({ icon, label, desc }) => (
              <div key={label} className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-subtle p-6">
                <div className="w-12 h-12 rounded-xl bg-brand-pill text-primary flex items-center justify-center mb-4">
                  {icon}
                </div>
                <h3 className="font-semibold text-on-surface mb-1">{label}</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA banner */}
      <section className="bg-primary py-20">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 text-center">
          <h2 className="font-editorial text-4xl md:text-5xl font-medium text-on-primary tracking-tight mb-4">
            Have seats to share?
          </h2>
          <p className="text-on-primary-container text-lg mb-8 max-w-lg mx-auto">
            Publish a ride in minutes. Split fuel costs and reduce your environmental impact.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/offer"
              className="inline-flex items-center gap-2 bg-secondary-container text-on-secondary-fixed font-semibold px-8 py-4 rounded-full hover:bg-secondary-fixed-dim transition-colors shadow-sm text-base"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              Offer a ride
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-on-primary/10 text-on-primary font-semibold px-8 py-4 rounded-full hover:bg-on-primary/20 transition-colors text-base"
            >
              Create an account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
