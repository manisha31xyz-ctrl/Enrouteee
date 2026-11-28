import { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { Pagination } from '../../components/common/Pagination';
import { statusMeta, humanize } from '../../utils/enums';
import { formatDate, extractApiError } from '../../utils/formatters';

const PAGE_SIZE = 20;

function NotifyBadge({ value }) {
  if (!value) return <Badge variant="neutral">—</Badge>;
  const meta = statusMeta('notificationStatus', value);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export default function AdminSafetyPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getSafetyEvents({ page, size: PAGE_SIZE });
      setItems(data?.content || []);
      setTotalPages(data?.totalPages || 1);
      setTotalElements(data?.totalElements || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Safety events"
        eyebrow="Admin"
        icon="health_and_safety"
        description="Monitoring feed of SOS triggers and incident reports."
        actions={<span className="text-sm text-on-surface-variant">{totalElements} events</span>}
      />

      {loading && <SkeletonList count={4} lines={2} />}
      {!loading && error && <ErrorState title="Couldn't load safety events" message={error} onRetry={load} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState icon="health_and_safety" title="No safety events" description="No SOS events or incident reports have been recorded." />
      )}

      {!loading && !error && items.length > 0 && (
        <Card padding="p-0" className="overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-container-low text-on-surface-variant">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Event</th>
                  <th className="text-left font-semibold px-4 py-3">Type</th>
                  <th className="text-left font-semibold px-4 py-3">Note</th>
                  <th className="text-left font-semibold px-4 py-3">Ride</th>
                  <th className="text-left font-semibold px-4 py-3">Tracking</th>
                  <th className="text-left font-semibold px-4 py-3">Notification</th>
                  <th className="text-left font-semibold px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {items.map((event) => (
                  <tr key={event.id} className="hover:bg-surface-container-low/60 align-top">
                    <td className="px-4 py-3 font-semibold text-on-surface">#{event.id}</td>
                    <td className="px-4 py-3 text-on-surface">{humanize(event.type)}</td>
                    <td className="px-4 py-3 text-on-surface-variant max-w-xs">{event.note || '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-on-surface">{event.rideId || '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-on-surface-variant break-all max-w-xs">
                      {event.trackingPath || '—'}
                    </td>
                    <td className="px-4 py-3"><NotifyBadge value={event.notifyStatus} /></td>
                    <td className="px-4 py-3 text-on-surface-variant">{formatDate(event.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-brand-border">
            {items.map((event) => (
              <div key={event.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-on-surface">Event #{event.id}</span>
                  <NotifyBadge value={event.notifyStatus} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                  <span>Type: <span className="text-on-surface">{humanize(event.type)}</span></span>
                  <span>Ride: <span className="font-mono text-on-surface">{event.rideId || '—'}</span></span>
                  <span>Created: <span className="text-on-surface">{formatDate(event.createdAt)}</span></span>
                </div>
                {event.note && <p className="text-xs text-on-surface-variant">{event.note}</p>}
                {event.trackingPath && (
                  <p className="text-xs text-on-surface-variant break-all">Tracking: {event.trackingPath}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
    </div>
  );
}
