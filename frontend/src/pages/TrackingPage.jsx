import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { trackingService } from '../services/trackingService';
import { TrackingSocket } from '../services/realtime/trackingSocket';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Card } from '../components/common/Card';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Loader } from '../components/common/Loader';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { formatDate, formatTime, formatDuration, extractApiError } from '../utils/formatters';
import { statusMeta, humanize } from '../utils/enums';
import {
  MapPin, Clock, ExternalLink, Play, CheckCircle2, AlertTriangle,
  Navigation, Copy, Share2, Link2,
} from 'lucide-react';

const POLL_INTERVAL_MS = 20000;

/** Live / connecting pill for the WebSocket state. */
function ConnectionPill({ connected }) {
  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
        connected
          ? 'bg-tertiary-fixed text-on-tertiary-fixed'
          : 'bg-surface-container-high text-on-surface-variant'
      }`}
    >
      <span className="relative flex h-2 w-2">
        {connected && (
          <span className="absolute inline-flex h-full w-full rounded-full bg-current opacity-60 animate-ping" />
        )}
        <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
      </span>
      {connected ? 'Live' : 'Connecting…'}
    </span>
  );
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
          The live pin appears here as soon as the driver's device reports a location.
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

        {stale && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 bg-amber-100 text-amber-900 text-[11px] font-semibold px-2.5 py-1 rounded-full">
            <AlertTriangle className="w-3 h-3" />
            Stale
          </span>
        )}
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
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            This position looks stale — the driver's device may have lost its signal. The marker shows the last known point.
          </p>
        )}
      </div>
    </Card>
  );
}

function StatusChip({ label, value }) {
  return (
    <div className="flex items-center justify-between bg-surface-container-low rounded-xl px-4 py-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</span>
      <span className="text-sm font-semibold text-on-surface">{humanize(value)}</span>
    </div>
  );
}

export default function TrackingPage() {
  const { id: rideId } = useParams();
  const { hasRole } = useAuth();
  const isDriver = hasRole(['DRIVER', 'BOTH']);

  const [tracking, setTracking] = useState(null);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);
  const [share, setShare] = useState(null);
  const [pendingAction, setPendingAction] = useState(null); // 'start' | 'complete' | null
  const [actionLoading, setActionLoading] = useState(false);
  const [geoError, setGeoError] = useState(null);

  const socketRef = useRef(null);

  const loadTracking = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await trackingService.getTracking(rideId);
        setTracking(data);
        // Seed the marker from the REST snapshot only until a live broadcast arrives.
        if (data?.latestLocation) setLocation((prev) => prev ?? data.latestLocation);
        if (silent) setError(null);
      } catch (err) {
        if (!silent) setError(extractApiError(err, 'Could not load live tracking.'));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [rideId]
  );

  // Initial fetch + periodic polling fallback.
  useEffect(() => {
    loadTracking();
    const interval = setInterval(() => loadTracking({ silent: true }), POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [loadTracking]);

  // Live updates over STOMP (server broadcasts to /topic/ride/{rideId}).
  useEffect(() => {
    if (!rideId) return undefined;
    const socket = new TrackingSocket(rideId, {
      onMessage: (msg) => setLocation(msg),
      onConnect: () => setConnected(true),
      onError: () => setConnected(false),
      onDisconnect: () => setConnected(false),
    });
    socketRef.current = socket;
    socket.activate();
    return () => {
      socket.deactivate();
      socketRef.current = null;
      setConnected(false);
    };
  }, [rideId]);

  // Driver publishes GPS to the backend while the ride is running.
  useEffect(() => {
    if (!isDriver || tracking?.rideStatus !== 'IN_PROGRESS') {
      setGeoError(null);
      return undefined;
    }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoError('Location sharing is not supported on this device.');
      return undefined;
    }

    let watchId;
    try {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setGeoError(null);
          const { latitude, longitude } = pos.coords;
          const recordedAt = new Date(pos.timestamp || Date.now()).toISOString();
          socketRef.current?.publishLocation(latitude, longitude, recordedAt);
        },
        (err) => setGeoError(err?.message || 'Location permission was denied.'),
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
      );
    } catch {
      setGeoError('Location sharing is unavailable.');
      return undefined;
    }

    return () => {
      try {
        navigator.geolocation.clearWatch(watchId);
      } catch {
        /* ignore */
      }
    };
  }, [isDriver, tracking?.rideStatus]);

  const runAction = async () => {
    if (!pendingAction) return;
    setActionLoading(true);
    try {
      const data =
        pendingAction === 'start'
          ? await trackingService.startRide(rideId)
          : await trackingService.completeRide(rideId);
      setTracking((prev) => ({ ...prev, ...data }));
      toast.success(pendingAction === 'start' ? 'Ride started — live tracking is on.' : 'Ride completed.');
      setPendingAction(null);
      loadTracking({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateShare = async () => {
    try {
      const data = await trackingService.createShareLink(rideId);
      setShare(data);
      setTracking((prev) => (prev ? { ...prev, sharingActive: true } : prev));
      toast.success('Live trip link created.');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleRevokeShare = async () => {
    try {
      await trackingService.revokeShareLink(rideId);
      setShare(null);
      setTracking((prev) => (prev ? { ...prev, sharingActive: false } : prev));
      toast.success('Live trip link revoked.');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const shareUrl = share ? `${window.location.origin}/track/${share.token}` : '';

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Link copied to clipboard.');
    } catch {
      toast.error('Could not copy the link.');
    }
  };

  if (loading) return <Loader fullPage label="Loading live tracking..." />;

  if (error) {
    return (
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-10">
        <ErrorState title="Couldn't load tracking" message={error} onRetry={() => loadTracking()} />
      </div>
    );
  }

  if (!tracking) {
    return (
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-10">
        <EmptyState
          icon="my_location"
          title="Tracking unavailable"
          description="We couldn't find live tracking for this ride."
        />
      </div>
    );
  }

  const statusDisplay = statusMeta('rideStatus', tracking.rideStatus);
  const displayedLocation = location || tracking.latestLocation;
  const etaLabel =
    tracking.etaTarget === 'PICKUP'
      ? 'until pickup'
      : tracking.etaTarget === 'DROPOFF'
        ? 'until drop-off'
        : null;
  const etaValue =
    tracking.etaMinutes != null ? formatDuration(tracking.etaMinutes) || `${tracking.etaMinutes} min` : null;

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-10">
      <PageHeader
        title="Live tracking"
        eyebrow="On the road"
        icon="my_location"
        description="Follow this trip as it happens — ride status, latest position and arrival estimate."
        actions={<ConnectionPill connected={connected} />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <LocationPanel location={displayedLocation} />
        </div>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-primary">Ride status</h2>
              <Badge variant={statusDisplay.variant}>{statusDisplay.label}</Badge>
            </div>
            <div className="space-y-3">
              <StatusChip label="Pickup" value={tracking.pickupStatus} />
              <StatusChip label="Drop-off" value={tracking.dropoffStatus} />
            </div>
          </Card>

          <Card>
            <h2 className="font-semibold text-primary flex items-center gap-2 mb-3">
              <Navigation className="w-4 h-4 text-secondary" />
              ETA
            </h2>
            {etaValue ? (
              <>
                <p className="font-editorial text-4xl text-primary">{etaValue}</p>
                {etaLabel && <p className="text-sm text-on-surface-variant mt-1">Estimated {etaLabel}</p>}
              </>
            ) : (
              <p className="text-sm text-on-surface-variant">
                An arrival estimate appears once the trip is moving.
              </p>
            )}
            {tracking.etaBasis && (
              <p className="text-xs text-on-surface-variant mt-3 pt-3 border-t border-brand-border">
                Basis: {tracking.etaBasis}
              </p>
            )}
          </Card>

          <Card>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Last updated</span>
                <span className="font-semibold text-on-surface">{formatTime(tracking.updatedAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Public live link</span>
                <span className="font-semibold text-on-surface">{tracking.sharingActive ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {isDriver && (
        <Card className="mt-6">
          <h2 className="font-semibold text-lg text-primary mb-4">Driver controls</h2>

          <div className="flex flex-wrap gap-3">
            {tracking.rideStatus === 'SCHEDULED' && (
              <Button variant="lime" onClick={() => setPendingAction('start')}>
                <Play className="w-4 h-4" />
                Start ride
              </Button>
            )}
            {tracking.rideStatus === 'IN_PROGRESS' && (
              <Button variant="primary" onClick={() => setPendingAction('complete')}>
                <CheckCircle2 className="w-4 h-4" />
                Complete ride
              </Button>
            )}
            {tracking.rideStatus !== 'SCHEDULED' && tracking.rideStatus !== 'IN_PROGRESS' && (
              <p className="text-sm text-on-surface-variant">No actions available for a {statusDisplay.label.toLowerCase()} ride.</p>
            )}
          </div>

          {isDriver && tracking.rideStatus === 'IN_PROGRESS' && (
            <div className="mt-4">
              {geoError ? (
                <p className="text-xs text-amber-900 bg-amber-100/70 rounded-lg px-3 py-2 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  Location sharing is off: {geoError} Passengers will still see the last reported position.
                </p>
              ) : (
                <p className="text-xs text-secondary flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5" />
                  Sharing your live location from this device.
                </p>
              )}
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-brand-border">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="font-semibold text-on-surface flex items-center gap-2">
                <Share2 className="w-4 h-4 text-secondary" />
                Share live trip
              </h3>
              {tracking.sharingActive && <Badge variant="lime">Active</Badge>}
            </div>
            <p className="text-sm text-on-surface-variant mb-4">
              Create a temporary public link so family or friends can follow this trip — no account needed.
            </p>

            {share ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 bg-surface-container-low rounded-xl px-3 py-2.5">
                  <Link2 className="w-4 h-4 text-on-surface-variant shrink-0" />
                  <span className="text-sm text-on-surface truncate flex-1">{shareUrl}</span>
                  <Button variant="secondary" size="sm" onClick={copyShareUrl}>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </Button>
                </div>
                {share.expiresAt && (
                  <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Expires {formatDate(share.expiresAt)} at {formatTime(share.expiresAt)}
                  </p>
                )}
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" size="sm" onClick={handleCreateShare}>
                    Regenerate link
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleRevokeShare}>
                    Revoke
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="secondary" onClick={handleCreateShare}>
                <Share2 className="w-4 h-4" />
                Share live trip
              </Button>
            )}
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={pendingAction !== null}
        onClose={() => {
          if (!actionLoading) setPendingAction(null);
        }}
        onConfirm={runAction}
        title={pendingAction === 'start' ? 'Start this ride?' : 'Complete this ride?'}
        message={
          pendingAction === 'start'
            ? 'This marks the ride as in progress and begins sharing your live location with booked passengers.'
            : 'This ends the trip. Live tracking stops and any active share link is revoked.'
        }
        confirmLabel={pendingAction === 'start' ? 'Start ride' : 'Complete ride'}
        variant="primary"
        loading={actionLoading}
      />
    </div>
  );
}
