import { Link } from 'react-router-dom';
import { formatDate, formatTime, formatCurrency } from '../../utils/formatters';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { ArrowRight, MapPin, Clock } from 'lucide-react';

const STATUS_MAP = {
  PENDING: { label: 'Pending', variant: 'warning' },
  CONFIRMED: { label: 'Confirmed', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'error' },
  CANCELLED: { label: 'Cancelled', variant: 'error' },
  COMPLETED: { label: 'Completed', variant: 'neutral' },
};

/**
 * BookingCard – for My Bookings (passenger view).
 * @param {{ booking: import('../../services/types').BookingDto, onCancel?: Function, onReview?: Function }} props
 */
export function BookingCard({ booking, onCancel, onReview }) {
  const { id, ride, seatsBooked, totalPrice, status, hasReviewed } = booking;
  const statusMeta = STATUS_MAP[status] || STATUS_MAP.PENDING;

  return (
    <article className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-subtle hover:shadow-card transition-all duration-200 overflow-hidden">
      <div className="p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* Route */}
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold text-on-surface">{ride?.origin}</span>
              <ArrowRight className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
              <span className="font-semibold text-on-surface">{ride?.destination}</span>
            </div>

            {/* Meta */}
            <div className="flex flex-wrap gap-3 text-xs text-on-surface-variant mt-1">
              {ride?.departureTime && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDate(ride.departureTime)} · {formatTime(ride.departureTime)}
                </span>
              )}
              {ride?.pickupPoint && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {ride.pickupPoint}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 mt-3 flex-wrap">
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              <span className="text-xs text-on-surface-variant">
                {seatsBooked} seat{seatsBooked !== 1 ? 's' : ''} · {formatCurrency(totalPrice)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-row md:flex-col items-center gap-2">
            <Link to={`/rides/${ride?.id}`}>
              <Button size="sm" variant="secondary">
                View ride
              </Button>
            </Link>
            {status === 'COMPLETED' && !hasReviewed && onReview && (
              <Button size="sm" variant="lime" onClick={() => onReview(booking)}>
                Leave review
              </Button>
            )}
            {(status === 'PENDING' || status === 'CONFIRMED') && onCancel && (
              <Button size="sm" variant="ghost" onClick={() => onCancel(booking)}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * MyRideCard – for My Rides (driver view), with passenger request list.
 * @param {{ ride: import('../../services/types').RideDto, onEdit?: Function, onCancel?: Function, onAccept?: Function, onReject?: Function }} props
 */
export function MyRideCard({ ride, onEdit, onCancel, onAccept, onReject }) {
  const { id, origin, destination, departureTime, availableSeats, pricePerSeat, status, bookings = [] } = ride;
  const pendingRequests = bookings.filter((b) => b.status === 'PENDING');

  return (
    <article className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-subtle overflow-hidden">
      <div className="p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-editorial text-xl font-medium text-primary">{origin}</span>
              <ArrowRight className="w-4 h-4 text-on-surface-variant shrink-0" />
              <span className="font-editorial text-xl font-medium text-primary">{destination}</span>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-on-surface-variant">
              {departureTime && (
                <span>{formatDate(departureTime)} · {formatTime(departureTime)}</span>
              )}
              <span>{availableSeats} seats left</span>
              <span>{formatCurrency(pricePerSeat)} / seat</span>
            </div>
            <div className="mt-2">
              <Badge variant={status === 'SCHEDULED' ? 'success' : status === 'CANCELLED' ? 'error' : 'neutral'}>
                {status}
              </Badge>
              {pendingRequests.length > 0 && (
                <Badge variant="warning" className="ml-2">
                  {pendingRequests.length} pending request{pendingRequests.length > 1 ? 's' : ''}
                </Badge>
              )}
            </div>
          </div>

          {/* Driver actions */}
          <div className="flex flex-wrap gap-2">
            {status === 'SCHEDULED' && onEdit && (
              <Button size="sm" variant="secondary" onClick={() => onEdit(ride)}>
                Edit
              </Button>
            )}
            {status === 'SCHEDULED' && onCancel && (
              <Button size="sm" variant="ghost" onClick={() => onCancel(ride)}>
                Cancel ride
              </Button>
            )}
            <Link to={`/rides/${id}`}>
              <Button size="sm" variant="outline">View</Button>
            </Link>
          </div>
        </div>

        {/* Passenger booking requests */}
        {pendingRequests.length > 0 && (
          <div className="mt-5 border-t border-brand-border pt-5 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Booking requests
            </p>
            {pendingRequests.map((booking) => (
              <div
                key={booking.id}
                className="flex items-center justify-between gap-4 bg-surface-container-low rounded-xl px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  {booking.passenger?.avatarUrl ? (
                    <img
                      src={booking.passenger.avatarUrl}
                      alt={booking.passenger.fullName}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                      {(booking.passenger?.fullName || '?').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-on-surface">{booking.passenger?.fullName || 'Passenger'}</p>
                    <p className="text-xs text-on-surface-variant">{booking.seatsBooked} seat{booking.seatsBooked !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {onAccept && (
                    <Button size="sm" variant="lime" onClick={() => onAccept(booking)}>
                      Accept
                    </Button>
                  )}
                  {onReject && (
                    <Button size="sm" variant="ghost" onClick={() => onReject(booking)}>
                      Reject
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
