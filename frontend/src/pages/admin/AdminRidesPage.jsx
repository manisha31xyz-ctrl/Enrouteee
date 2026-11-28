import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { Pagination } from '../../components/common/Pagination';
import { statusMeta } from '../../utils/enums';
import { formatCurrency, formatDate, formatTime, extractApiError } from '../../utils/formatters';

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function StatusBadge({ value }) {
  if (!value) return <span className="text-on-surface-variant">—</span>;
  const meta = statusMeta('rideStatus', value);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export default function AdminRidesPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getRides({
        status: status === 'ALL' ? undefined : status,
        page,
        size: PAGE_SIZE,
      });
      setItems(data?.content || []);
      setTotalPages(data?.totalPages || 1);
      setTotalElements(data?.totalElements || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(0);
  };

  const openCancel = (ride) => {
    setCancelTarget(ride);
    setCancelReason('');
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await adminService.cancelRide(cancelTarget.id, cancelReason.trim() || undefined);
      toast.success('Ride cancelled.');
      setCancelTarget(null);
      setCancelReason('');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Rides"
        eyebrow="Admin"
        icon="directions_car"
        description="Monitor published rides and administratively cancel when required."
        actions={<span className="text-sm text-on-surface-variant">{totalElements} rides</span>}
      />

      <Card className="mb-6">
        <Select
          label="Status"
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          options={STATUS_FILTERS}
          wrapperClassName="sm:w-64"
        />
      </Card>

      {loading && <SkeletonList count={4} lines={2} />}
      {!loading && error && <ErrorState title="Couldn't load rides" message={error} onRetry={load} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState icon="directions_car" title="No rides found" description="No rides match this filter." />
      )}

      {!loading && !error && items.length > 0 && (
        <Card padding="p-0" className="overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-container-low text-on-surface-variant">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Ride</th>
                  <th className="text-left font-semibold px-4 py-3">Route</th>
                  <th className="text-left font-semibold px-4 py-3">Departure</th>
                  <th className="text-left font-semibold px-4 py-3">Price</th>
                  <th className="text-left font-semibold px-4 py-3">Seats</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                  <th className="text-left font-semibold px-4 py-3">Driver</th>
                  <th className="text-right font-semibold px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {items.map((ride) => (
                  <tr key={ride.id} className="hover:bg-surface-container-low/60">
                    <td className="px-4 py-3">
                      <Link to={`/rides/${ride.id}`} className="font-semibold text-primary hover:underline">
                        #{ride.id}
                      </Link>
                      {ride.vehicleType && (
                        <p className="text-xs text-on-surface-variant">{ride.vehicleType}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-on-surface">
                      {ride.origin || '—'} → {ride.destination || '—'}
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">
                      {formatDate(ride.departureTime)} · {formatTime(ride.departureTime)}
                    </td>
                    <td className="px-4 py-3 text-on-surface">{formatCurrency(ride.pricePerSeat)}</td>
                    <td className="px-4 py-3 text-on-surface">
                      {ride.availableSeats ?? '—'}/{ride.totalSeats ?? '—'}
                    </td>
                    <td className="px-4 py-3"><StatusBadge value={ride.status} /></td>
                    <td className="px-4 py-3 text-on-surface">
                      <p className="truncate">{ride.driver?.fullName || '—'}</p>
                      <p className="text-xs text-on-surface-variant truncate">{ride.driver?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {ride.status === 'CANCELLED' ? (
                        <span className="text-xs text-on-surface-variant">Cancelled</span>
                      ) : (
                        <Button variant="danger" size="sm" onClick={() => openCancel(ride)}>Cancel</Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-brand-border">
            {items.map((ride) => (
              <div key={ride.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <Link to={`/rides/${ride.id}`} className="font-semibold text-primary hover:underline">
                    Ride #{ride.id}
                  </Link>
                  <StatusBadge value={ride.status} />
                </div>
                <p className="text-sm text-on-surface">{ride.origin || '—'} → {ride.destination || '—'}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                  <span>Departure: <span className="text-on-surface">{formatDate(ride.departureTime)} · {formatTime(ride.departureTime)}</span></span>
                  <span>Price: <span className="text-on-surface">{formatCurrency(ride.pricePerSeat)}</span></span>
                  <span>Seats: <span className="text-on-surface">{ride.availableSeats ?? '—'}/{ride.totalSeats ?? '—'}</span></span>
                  <span>Driver: <span className="text-on-surface">{ride.driver?.fullName || '—'}</span></span>
                </div>
                {ride.status !== 'CANCELLED' && (
                  <Button variant="danger" size="sm" onClick={() => openCancel(ride)}>Cancel ride</Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel ride"
        message={cancelTarget ? `Cancel the ride ${cancelTarget.origin || '—'} → ${cancelTarget.destination || '—'}? Affected passengers will be notified.` : ''}
        confirmLabel="Cancel ride"
        cancelLabel="Keep ride"
        variant="danger"
        loading={cancelling}
      >
        <Input
          label="Reason (optional)"
          wrapperClassName="mt-4"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Reason recorded in the audit trail"
        />
      </ConfirmDialog>
    </div>
  );
}
