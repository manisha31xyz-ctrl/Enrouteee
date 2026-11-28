import { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { StatCard } from '../../components/common/StatCard';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { formatCurrency, extractApiError } from '../../utils/formatters';
import { humanize } from '../../utils/enums';

const num = (value) => (value === null || value === undefined ? '—' : value);

function formatUptime(seconds) {
  if (seconds === null || seconds === undefined) return '—';
  const total = Math.max(0, Math.floor(Number(seconds)));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(' ');
}

function Stat({ label, value, icon, tone }) {
  return <StatCard label={label} value={value} icon={icon} tone={tone} />;
}

export default function AdminOverviewPage() {
  const [analytics, setAnalytics] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [analyticsData, statusData] = await Promise.all([
        adminService.getAnalytics(),
        adminService.getSystemStatus(),
      ]);
      setAnalytics(analyticsData);
      setStatus(statusData);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Overview"
        eyebrow="Admin"
        icon="dashboard"
        description="Platform-wide analytics, runtime health and configured external providers."
      />

      {loading && <SkeletonList count={3} lines={2} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" />}
      {!loading && error && <ErrorState title="Couldn't load the dashboard" message={error} onRetry={load} />}

      {!loading && !error && (
        <div className="space-y-8">
          {/* Analytics */}
          <section>
            <h2 className="font-editorial text-xl font-medium text-primary mb-4">Analytics</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Total users" value={num(analytics?.totalUsers)} icon="group" />
              <Stat label="Drivers" value={num(analytics?.drivers)} icon="directions_car" />
              <Stat label="Passengers" value={num(analytics?.passengers)} icon="person" />
              <Stat label="Bookings total" value={num(analytics?.bookingsTotal)} icon="confirmation_number" />
              <Stat label="Rides total" value={num(analytics?.ridesTotal)} icon="route" />
              <Stat label="Rides completed" value={num(analytics?.ridesCompleted)} icon="check_circle" tone="success" />
              <Stat label="Rides cancelled" value={num(analytics?.ridesCancelled)} icon="cancel" tone="error" />
              <Stat
                label="Confirmed revenue"
                value={formatCurrency(analytics?.confirmedRevenue)}
                icon="payments"
                tone="lime"
              />
              <Stat
                label="Verifications pending"
                value={num(analytics?.verificationsPending)}
                icon="verified_user"
                tone="warning"
              />
              <Stat label="Reviews flagged" value={num(analytics?.reviewsFlagged)} icon="flag" tone="warning" />
              <Stat
                label="Disputed cancellations"
                value={num(analytics?.disputedCancellations)}
                icon="gavel"
                tone="warning"
              />
              <Stat label="Compensation records" value={num(analytics?.compensationRecords)} icon="receipt_long" />
              <Stat label="Safety events" value={num(analytics?.safetyEventsTotal)} icon="health_and_safety" />
              <Stat label="SOS events" value={num(analytics?.sosEvents)} icon="sos" tone="error" />
            </div>
          </section>

          {/* System status */}
          <section>
            <h2 className="font-editorial text-xl font-medium text-primary mb-4">System status</h2>
            <Card className="space-y-6">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Uptime</p>
                  <p className="font-editorial text-2xl font-medium text-primary mt-1">
                    {formatUptime(status?.uptimeSeconds)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Memory</p>
                  <p className="font-editorial text-2xl font-medium text-primary mt-1">
                    {num(status?.memoryUsedMb)} <span className="text-base text-on-surface-variant">/ {num(status?.memoryMaxMb)} MB</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Processors</p>
                  <p className="font-editorial text-2xl font-medium text-primary mt-1">
                    {num(status?.availableProcessors)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Java</p>
                  <p className="font-editorial text-2xl font-medium text-primary mt-1">
                    {status?.javaVersion || '—'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-3">
                  External providers
                </p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(status?.providersConfigured || {}).length === 0 && (
                    <span className="text-sm text-on-surface-variant">No providers reported.</span>
                  )}
                  {Object.entries(status?.providersConfigured || {}).map(([name, configured]) => (
                    <Badge key={name} variant={configured ? 'success' : 'neutral'}>
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {configured ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      {humanize(name)} · {configured ? 'configured' : 'not configured'}
                    </Badge>
                  ))}
                </div>
              </div>
            </Card>
          </section>
        </div>
      )}
    </div>
  );
}
