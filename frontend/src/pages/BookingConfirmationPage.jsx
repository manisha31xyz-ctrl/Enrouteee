import { useParams, Link } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { useFetch } from '../hooks/useFetch';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Card } from '../components/common/Card';
import { Loader } from '../components/common/Loader';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { Avatar } from '../components/common/Avatar';
import { formatCurrency, formatDate, formatTime } from '../utils/formatters';
import { CheckCircle2, Clock, MapPin, ArrowRight, Ticket } from 'lucide-react';

const STATUS_MAP = {
  PENDING: { label: 'Awaiting driver approval', variant: 'warning' },
  CONFIRMED: { label: 'Confirmed', variant: 'success' },
  COMPLETED: { label: 'Completed', variant: 'neutral' },
  CANCELLED: { label: 'Cancelled', variant: 'error' },
  REJECTED: { label: 'Declined', variant: 'error' },
};

export default function BookingConfirmationPage() {
  const { id } = useParams();
  const { data: booking, loading, error, refetch } = useFetch(
    () => bookingService.getBookingById(id),
    [id]
  );

  if (loading) return <Loader fullPage label="Loading your booking..." />;
  if (error)
    return (
      <div className="max-w-2xl mx-auto px-5 py-16">
        <ErrorState title="Couldn't load booking" message={error} onRetry={refetch} />
      </div>
    );
  if (!booking)
    return (
      <div className="max-w-2xl mx-auto px-5 py-16">
        <EmptyState
          icon="confirmation_number"
          title="Booking not found"
          description="We couldn't find this booking. It may have been cancelled."
          actionLabel="My bookings"
          onAction={() => {}}
        />
      </div>
    );

  const { ride, status, seatsBooked, totalPrice, paymentMethod, notes, passenger } = booking;
  const statusMeta = STATUS_MAP[status] || STATUS_MAP.PENDING;
  const isPending = status === 'PENDING';

  return (
    <div className="max-w-2xl mx-auto px-5 md:px-8 py-12">
      {/* Header */}
      <div className="text-center mb-8">
        <div
          className={`w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center ${
            isPending ? 'bg-amber-100 text-amber-900' : 'bg-tertiary-fixed text-on-tertiary-fixed'
          }`}
        >
          {isPending ? <Clock className="w-8 h-8" /> : <CheckCircle2 className="w-8 h-8" />}
        </div>
        <h1 className="font-editorial text-3xl font-medium text-primary">
          {isPending ? 'Request sent' : 'Booking confirmed'}
        </h1>
        <p className="text-on-surface-variant mt-1">
          {isPending
            ? 'The driver will review your request and confirm shortly.'
            : 'Your seat is reserved. Have a great journey!'}
        </p>
      </div>

      {/* Ticket */}
      <Card className="overflow-hidden" padding="p-0">
        <div className="bg-primary text-on-primary px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Ticket className="w-5 h-5" />
            <span className="font-editorial text-xl font-medium">Enroute ticket</span>
          </div>
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-lg text-on-surface">{ride?.origin}</span>
            <ArrowRight className="w-4 h-4 text-on-surface-variant shrink-0" />
            <span className="font-semibold text-lg text-on-surface">{ride?.destination}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wider text-on-surface-variant mb-0.5">Departure</p>
              <p className="font-semibold text-on-surface">
                {ride?.departureTime ? `${formatDate(ride.departureTime)} · ${formatTime(ride.departureTime)}` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-on-surface-variant mb-0.5">Seats</p>
              <p className="font-semibold text-on-surface">{seatsBooked}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-on-surface-variant mb-0.5">Total paid</p>
              <p className="font-semibold text-primary">{formatCurrency(totalPrice)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-on-surface-variant mb-0.5">Payment</p>
              <p className="font-semibold text-on-surface">{paymentMethod || '—'}</p>
            </div>
          </div>

          {ride?.pickupPoint && (
            <p className="flex items-center gap-1.5 text-sm text-on-surface-variant">
              <MapPin className="w-4 h-4" />
              {ride.pickupPoint}
            </p>
          )}

          {(ride?.driver || passenger) && (
            <div className="flex items-center gap-3 bg-surface-container-low rounded-xl px-4 py-3">
              <Avatar
                src={ride?.driver?.avatarUrl}
                name={ride?.driver?.fullName}
                size="md"
              />
              <div>
                <p className="text-xs uppercase tracking-wider text-on-surface-variant">Driver</p>
                <p className="text-sm font-semibold text-on-surface">{ride?.driver?.fullName || '—'}</p>
              </div>
            </div>
          )}

          <div className="border-t border-dashed border-brand-border pt-4 flex items-center justify-between">
            <span className="text-xs text-on-surface-variant">Booking reference</span>
            <span className="font-mono text-sm font-semibold text-primary">{booking.id}</span>
          </div>

          {notes && (
            <p className="text-xs text-on-surface-variant">
              Your notes: <span className="text-on-surface">{notes}</span>
            </p>
          )}
        </div>
      </Card>

      <div className="flex flex-col sm:flex-row gap-3 mt-6">
        <Link to="/account/my-bookings" className="flex-1">
          <Button variant="primary" size="lg" className="w-full">
            View my bookings
          </Button>
        </Link>
        <Link to="/search" className="flex-1">
          <Button variant="secondary" size="lg" className="w-full">
            Find another ride
          </Button>
        </Link>
      </div>
    </div>
  );
}
