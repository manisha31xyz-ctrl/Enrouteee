import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { trackingService } from '../services/trackingService';
import { Badge } from '../components/common/Badge';
import { Card } from '../components/common/Card';
import { Loader } from '../components/common/Loader';
import { ErrorState } from '../components/common/ErrorState';
import { PageHeader } from '../components/common/PageHeader';
import { formatTime, formatDuration, extractApiError } from '../utils/formatters';
import { statusMeta } from '../utils/enums';
import { MapPin, Clock, ExternalLink, Navigation, ArrowRight } from 'lucide-react';

const POLL_INTERVAL_MS = 20000;

function friendlyError(err) {
  const status = err?.response?.status;
  if (status === 403 || status === 404) {
    return 'This tracking link is invalid, has expired, or was revoked by the driver.';
  }
  return extractApiError(err, 'We could not load this shared trip right now.');
}

/** Lightweight, map-library-free view of the latest reported position. */
function LocationPanel({ location }) {
  if (!location || location.lat == null || location.lng == null) {
    return (
      <Card className="flex flex-col items-center justify-center text-center py-16">
        <div className="w-16 h-16 rounded-2xl bg-brand-pill flex items-center justify-center text-primary mb-4">
          <span className="material-symbols-outlined text-3xl">location_searching</span>
        </div>
        <h3 className="font-editorial text-xl font-medium text-primary mb-1">Waiting for a position</h3>
        <p className="text-sm text-on-surface-variant max-w-sm">
          The live pin appears here once the driver's device reports a location.
        </p>
      </Card>
    );
  }

  const { lat, lng, recordedAt, stale } = location;
  const osmUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`;

  return (
    <Card padding="p-0" className="overflow-hidden">
      <div className="relative h-48 bg-gradient-to-br from-primary via-primary-container to-secondary-container">
        <svg
          viewBox="0 0 400 200"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full text-white/40"
          aria-hidden="true"
        >
          <path
            d="M-10 150 C 90 40 210 190 410 60"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray="10 10"
            strokeLinecap="round"
          />
          <circle cx="40" cy="140" r="5" fill="currentColor" />
          <circle cx="370" cy="66" r="5" fill="currentColor" />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center">
          <span className="absolute w-16 h-16 rounded-full bg-white/20 animate-ping" />
          <span className="relative flex items-center justify-center w-12 h-12 rounded-full bg-white text-primary shadow-lg">
            <MapPin className="w-6 h-6" />
          </span>
        </div>

        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-black/25 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm">
          <span className="material-symbols-outlined text-[14px]">smartphone</span>
          Live from the driver's device
        </span>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-on-surface-variant font-semibold mb-0.5">Latitude</p>
            <p className="font-editorial text-2xl text-primary tabular-nums">{Number(lat).toFixed(5)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-on-surface-variant font-semibold mb-0.5">Longitude</p>
            <p className="font-editorial text-2xl text-primary tabular-nums">{Number(lng).toFixed(5)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-5 border-t border-brand-border">
          <span className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant">
            <Clock className="w-4 h-4" />
            Recorded {formatTime(recordedAt)}
          </span>
          <a
            href={osmUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            Open in OpenStreetMap
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {stale && (
          <p className="mt-4 text-xs text-amber-900 bg-amber-100/70 rounded-lg px-3 py-2 flex items-start gap-2">
            <span className="material-symbols-outlined text-[16px] shrink-0">warning</span>
            This position looks stale — the driver's device may have lost its signal. The marker shows the last known point.
          </p>
        )}
      </div>
    </Card>
  );
}

export default function SharedTrackingPage() {
  const { token } = useParams();
  const [view, setView] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadView = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await trackingService.getSharedView(token);
        setView(data);
        if (silent) setError(null);
      } catch (err) {
        if (!silent) setError(friendlyError(err));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadView();
    const interval = setInterval(() => loadView({ silent: true }), POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [loadView]);

  if (loading) return <Loader fullPage label="Loading shared trip..." />;

  if (error) {
    return (
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-10">
        <ErrorState title="This link isn't available" message={error} onRetry={() => loadView()} />
      </div>
    );
  }

  if (!view) {
    return (
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-10">
        <ErrorState
          title="This link isn't available"
          message="This tracking link is invalid, has expired, or was revoked by the driver."
        />
      </div>
    );
  }

  const statusDisplay = statusMeta('rideStatus', view.rideStatus);
  const etaValue =
    view.etaMinutes != null ? formatDuration(view.etaMinutes) || `${view.etaMinutes} min` : null;

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-10">
      <PageHeader
        title="Live trip"
        eyebrow="Shared tracking"
        icon="my_location"
        description="A read-only view shared by the driver. You can follow the journey below."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <LocationPanel location={view.latestLocation} />
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="font-semibold text-primary mb-4">Trip</h2>
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center pt-1">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                <span className="flex-1 w-0.5 my-1 bg-outline-variant" style={{ minHeight: '1.5rem' }} />
                <span className="w-2.5 h-2.5 rounded-sm bg-secondary-container" />
              </div>
              <div className="flex-1 space-y-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-on-surface-variant font-semibold">From</p>
                  <p className="font-semibold text-on-surface">{view.origin || '—'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-on-surface-variant font-semibold">To</p>
                  <p className="font-semibold text-on-surface">{view.destination || '—'}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-primary">Status</h2>
              <Badge variant={statusDisplay.variant}>{statusDisplay.label}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-on-surface-variant">Last updated</span>
              <span className="font-semibold text-on-surface">{formatTime(view.updatedAt)}</span>
            </div>
          </Card>

          <Card>
            <h2 className="font-semibold text-primary flex items-center gap-2 mb-3">
              <Navigation className="w-4 h-4 text-secondary" />
              ETA
            </h2>
            {etaValue ? (
              <p className="font-editorial text-4xl text-primary">{etaValue}</p>
            ) : (
              <p className="text-sm text-on-surface-variant">
                An arrival estimate appears once the trip is moving.
              </p>
            )}
            {view.etaBasis && (
              <p className="text-xs text-on-surface-variant mt-3 pt-3 border-t border-brand-border">
                Basis: {view.etaBasis}
              </p>
            )}
          </Card>
        </div>
      </div>

      <p className="mt-6 text-xs text-on-surface-variant flex items-center gap-1.5">
        <ArrowRight className="w-3.5 h-3.5" />
        This page updates automatically and is read-only.
      </p>
    </div>
  );
}
