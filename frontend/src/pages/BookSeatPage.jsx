import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { rideService } from '../services/rideService';
import { bookingService } from '../services/bookingService';
import { useFetch } from '../hooks/useFetch';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Card } from '../components/common/Card';
import { Loader } from '../components/common/Loader';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { Avatar } from '../components/common/Avatar';
import { StarRating } from '../components/common/StarRating';
import { Textarea } from '../components/common/Textarea';
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatDuration,
  extractApiError,
} from '../utils/formatters';
import { ArrowLeft, ArrowRight, Clock, MapPin, Users, Check, Zap } from 'lucide-react';

const SERVICE_FEE = 0;

// Static payment options — generic UI choices, not ride/user data.
const PAYMENT_METHODS = [
  { value: 'PAY_ONLINE', label: 'Pay online', hint: 'Secure card payment at booking time' },
  { value: 'CASH', label: 'Cash to driver', hint: 'Settle directly with the driver on the day' },
];

const STEP_LABELS = ['Seats & notes', 'Payment', 'Review'];

function StepIndicator({ current }) {
  return (
    <ol className="flex items-center justify-center gap-2 mb-8">
      {STEP_LABELS.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-colors ${
              i < current
                ? 'bg-secondary-container text-on-secondary-fixed'
                : i === current
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-high text-on-surface-variant'
            }`}
          >
            {i < current ? <Check className="w-4 h-4" /> : i + 1}
          </span>
          <span
            className={`hidden sm:block text-xs font-semibold ${i === current ? 'text-primary' : 'text-on-surface-variant'}`}
          >
            {label}
          </span>
          {i < STEP_LABELS.length - 1 && <span className="w-6 h-px bg-outline-variant" />}
        </li>
      ))}
    </ol>
  );
}

export default function BookSeatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: ride, loading, error, refetch } = useFetch(
    () => rideService.getRideById(id),
    [id]
  );

  const [step, setStep] = useState(0);
  const [seats, setSeats] = useState(1);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('PAY_ONLINE');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Loader fullPage label="Loading ride..." />;
  if (error)
    return (
      <div className="max-w-3xl mx-auto px-5 py-16">
        <ErrorState title="Couldn't load ride" message={error} onRetry={refetch} />
      </div>
    );
  if (!ride)
    return (
      <div className="max-w-3xl mx-auto px-5 py-16">
        <EmptyState
          icon="directions_car"
          title="Ride not available"
          description="This ride may have been cancelled or removed."
          actionLabel="Search rides"
          onAction={() => navigate('/search')}
        />
      </div>
    );

  const {
    origin,
    destination,
    departureTime,
    durationMinutes,
    availableSeats,
    pricePerSeat,
    driver,
    pickupPoint,
  } = ride;

  const maxSeats = Math.max(1, availableSeats || 1);
  const subtotal = Number(pricePerSeat || 0) * seats;
  const total = subtotal + SERVICE_FEE;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      // TODO [SPRING BOOT]: Create passenger booking — validate seats atomically, decrement availability when instant book, persist notes & payment method | POST /api/bookings | request: { rideId, seats, notes, paymentMethod } | response: BookingDto
      const booking = await bookingService.createBooking({
        rideId: id,
        seats,
        notes: notes.trim() || undefined,
        paymentMethod,
      });
      toast.success(
        ride.preferences?.instantBook
          ? 'Booking confirmed!'
          : 'Request sent — the driver will confirm shortly.'
      );
      navigate(`/bookings/${booking.id}/confirmation`);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not complete the booking.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-10">
      <Link
        to={`/rides/${id}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to ride
      </Link>

      <div className="text-center mb-8">
        <h1 className="font-editorial text-4xl font-medium text-primary">Book your seat</h1>
        <p className="text-on-surface-variant mt-1">
          {origin} → {destination}
        </p>
      </div>

      <StepIndicator current={step} />

      {/* Step 1 — Seats & notes */}
      {step === 0 && (
        <Card className="space-y-6">
          <div className="flex items-center justify-between bg-surface-container-low rounded-xl px-4 py-3">
            <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
              <Users className="w-4 h-4" />
              Seats to book
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSeats((v) => Math.max(1, v - 1))}
                disabled={seats <= 1}
                className="w-8 h-8 rounded-full bg-surface-container text-on-surface flex items-center justify-center font-bold disabled:opacity-40 hover:bg-surface-container-high transition-colors"
              >
                −
              </button>
              <span className="w-6 text-center font-bold text-primary">{seats}</span>
              <button
                type="button"
                onClick={() => setSeats((v) => Math.min(maxSeats, v + 1))}
                disabled={seats >= maxSeats}
                className="w-8 h-8 rounded-full bg-surface-container text-on-surface flex items-center justify-center font-bold disabled:opacity-40 hover:bg-surface-container-high transition-colors"
              >
                +
              </button>
            </div>
          </div>

          <Textarea
            label="Notes for the driver (optional)"
            placeholder="Pickup preferences, luggage, arrival time flexibility..."
            value={notes}
            maxLength={300}
            onChange={(e) => setNotes(e.target.value)}
          />

          <Button size="lg" className="w-full" onClick={() => setStep(1)}>
            Continue to payment <ArrowRight className="w-4 h-4" />
          </Button>
        </Card>
      )}

      {/* Step 2 — Payment */}
      {step === 1 && (
        <Card className="space-y-5">
          <h2 className="font-semibold text-lg text-primary">Payment method</h2>
          <div className="space-y-3">
            {PAYMENT_METHODS.map((method) => {
              const selected = paymentMethod === method.value;
              return (
                <button
                  key={method.value}
                  type="button"
                  onClick={() => setPaymentMethod(method.value)}
                  aria-pressed={selected}
                  className={`w-full text-left flex items-start justify-between gap-4 rounded-xl border px-4 py-3.5 transition-colors ${
                    selected
                      ? 'border-primary bg-brand-pill'
                      : 'border-brand-border bg-surface-container-low hover:bg-surface-container'
                  }`}
                >
                  <span>
                    <span className="block text-sm font-semibold text-on-surface">{method.label}</span>
                    <span className="block text-xs text-on-surface-variant">{method.hint}</span>
                  </span>
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      selected ? 'border-primary' : 'border-outline-variant'
                    }`}
                  >
                    {selected && <span className="w-2.5 h-2.5 rounded-full bg-primary" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="secondary" size="lg" className="flex-1" onClick={() => setStep(0)}>
              Back
            </Button>
            <Button size="lg" className="flex-1" onClick={() => setStep(2)}>
              Review <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </Card>
      )}

      {/* Step 3 — Review & confirm */}
      {step === 2 && (
        <div className="space-y-6">
          <Card className="space-y-4">
            <h2 className="font-semibold text-lg text-primary">Trip summary</h2>
            <div className="flex items-center gap-3 text-sm text-on-surface-variant flex-wrap">
              <span className="flex items-center gap-1 font-semibold text-on-surface">
                <Clock className="w-4 h-4 text-secondary" />
                {formatTime(departureTime)} · {formatDate(departureTime)}
              </span>
              {durationMinutes && <span>{formatDuration(durationMinutes)}</span>}
            </div>
            {pickupPoint && (
              <p className="flex items-center gap-1.5 text-sm text-on-surface-variant">
                <MapPin className="w-4 h-4" />
                {pickupPoint}
              </p>
            )}
            {driver && (
              <div className="flex items-center justify-between gap-4 bg-surface-container-low rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <Avatar src={driver.avatarUrl} name={driver.fullName} size="md" />
                  <div>
                    <p className="text-sm font-semibold text-on-surface">{driver.fullName}</p>
                    <StarRating value={driver.rating} size="sm" />
                  </div>
                </div>
                {ride.preferences?.instantBook && (
                  <Badge variant="lime">
                    <Zap className="w-3 h-3" />
                    Instant
                  </Badge>
                )}
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-semibold text-lg text-primary">Price breakdown</h2>
            <div className="divide-y divide-brand-border text-sm">
              <div className="flex justify-between py-2.5">
                <span className="text-on-surface-variant">
                  {formatCurrency(pricePerSeat)} × {seats} seat{seats !== 1 ? 's' : ''}
                </span>
                <span className="font-semibold text-on-surface">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-on-surface-variant">Service fee</span>
                <span className="font-semibold text-on-surface">{formatCurrency(SERVICE_FEE)}</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="font-semibold text-primary">Total</span>
                <span className="font-bold text-primary text-lg">{formatCurrency(total)}</span>
              </div>
            </div>
            <p className="text-xs text-on-surface-variant">
              Payment method:{' '}
              <span className="font-semibold text-on-surface">
                {PAYMENT_METHODS.find((m) => m.value === paymentMethod)?.label}
              </span>
            </p>
            {notes && (
              <p className="text-xs text-on-surface-variant">
                Notes: <span className="text-on-surface">{notes}</span>
              </p>
            )}
          </Card>

          <div className="flex gap-3">
            <Button variant="secondary" size="lg" className="flex-1" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              variant="lime"
              size="lg"
              className="flex-1"
              loading={submitting}
              onClick={handleConfirm}
            >
              {ride.preferences?.instantBook ? 'Confirm booking' : 'Send request'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
