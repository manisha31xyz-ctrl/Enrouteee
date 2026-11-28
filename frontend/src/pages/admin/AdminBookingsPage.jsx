import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Select } from '../../components/common/Select';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { Pagination } from '../../components/common/Pagination';
import { statusMeta } from '../../utils/enums';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'COMPLETED', label: 'Completed' },
];

function StatusBadge({ value }) {
  if (!value) return <span className="text-on-surface-variant">—</span>;
  const meta = statusMeta('bookingStatus', value);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

function rideLabel(booking) {
  const ride = booking.ride;
  if (!ride) return '—';
  return `${ride.origin || '—'} → ${ride.destination || '—'}`;
}

export default function AdminBookingsPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getBookings({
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

  return (
    <div>
      <PageHeader
        title="Bookings"
        eyebrow="Admin"
        icon="confirmation_number"
        description="Read-only monitoring of passenger bookings across the platform."
        actions={<span className="text-sm text-on-surface-variant">{totalElements} bookings</span>}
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
      {!loading && error && <ErrorState title="Couldn't load bookings" message={error} onRetry={load} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState icon="confirmation_number" title="No bookings found" description="No bookings match this filter." />
      )}

      {!loading && !error && items.length > 0 && (
        <Card padding="p-0" className="overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-container-low text-on-surface-variant">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Booking</th>
                  <th className="text-left font-semibold px-4 py-3">Ride</th>
                  <th className="text-left font-semibold px-4 py-3">Passenger</th>
                  <th className="text-left font-semibold px-4 py-3">Seats</th>
                  <th className="text-left font-semibold px-4 py-3">Total</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                  <th className="text-left font-semibold px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {items.map((booking) => (
                  <tr key={booking.id} className="hover:bg-surface-container-low/60">
                    <td className="px-4 py-3 font-semibold text-on-surface">#{booking.id}</td>
                    <td className="px-4 py-3">
                      {booking.rideId ? (
                        <Link to={`/rides/${booking.rideId}`} className="text-primary hover:underline">
                          {rideLabel(booking)}
                        </Link>
                      ) : (
                        rideLabel(booking)
                      )}
                    </td>
                    <td className="px-4 py-3 text-on-surface">
                      <p className="truncate">{booking.passenger?.fullName || '—'}</p>
                      <p className="text-xs text-on-surface-variant truncate">{booking.passenger?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3 text-on-surface">{booking.seatsBooked ?? '—'}</td>
                    <td className="px-4 py-3 text-on-surface">{formatCurrency(booking.totalPrice)}</td>
                    <td className="px-4 py-3"><StatusBadge value={booking.status} /></td>
                    <td className="px-4 py-3 text-on-surface-variant">{formatDate(booking.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-brand-border">
            {items.map((booking) => (
              <div key={booking.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-on-surface">Booking #{booking.id}</span>
                  <StatusBadge value={booking.status} />
                </div>
                {booking.rideId ? (
                  <Link to={`/rides/${booking.rideId}`} className="text-sm text-primary hover:underline block">
                    {rideLabel(booking)}
                  </Link>
                ) : (
                  <p className="text-sm text-on-surface">{rideLabel(booking)}</p>
                )}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                  <span>Passenger: <span className="text-on-surface">{booking.passenger?.fullName || '—'}</span></span>
                  <span>Seats: <span className="text-on-surface">{booking.seatsBooked ?? '—'}</span></span>
                  <span>Total: <span className="text-on-surface">{formatCurrency(booking.totalPrice)}</span></span>
                  <span>Created: <span className="text-on-surface">{formatDate(booking.createdAt)}</span></span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
    </div>
  );
}
