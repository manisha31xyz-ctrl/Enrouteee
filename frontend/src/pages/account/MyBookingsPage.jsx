import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { bookingService } from '../../services/bookingService';
import { BookingCard } from '../../components/bookings/BookingCard';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { ReviewModal } from '../../components/common/ReviewModal';
import { extractApiError } from '../../utils/formatters';
import { useNavigate } from 'react-router-dom';

const TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
];

export default function MyBookingsPage() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [reviewTarget, setReviewTarget] = useState(null);

  const fetchBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      // TODO [SPRING BOOT]: Return all bookings for authenticated passenger ordered by departure date | GET /api/bookings/my | request: none (JWT) | response: List<BookingDto>
      const data = await bookingService.getMyBookings();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleCancel = async (booking) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      // TODO [SPRING BOOT]: Cancel passenger booking and restore seats | PATCH /api/bookings/{id}/cancel | request: path param id | response: BookingDto
      await bookingService.cancelBooking(booking.id);
      toast.success('Booking cancelled.');
      fetchBookings();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const now = new Date();
  const upcoming = bookings.filter(
    (b) => b.status !== 'CANCELLED' && b.status !== 'COMPLETED' && new Date(b.ride?.departureTime) > now
  );
  const past = bookings.filter(
    (b) => b.status === 'COMPLETED' || b.status === 'CANCELLED' || new Date(b.ride?.departureTime) <= now
  );
  const displayed = activeTab === 'upcoming' ? upcoming : past;

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-editorial text-3xl font-medium text-primary">My bookings</h1>
        <p className="text-sm text-on-surface-variant mt-1">Your upcoming and past carpool bookings</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-brand-border mb-6">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === key
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {label}
            <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${activeTab === key ? 'bg-brand-pill text-primary' : 'bg-surface-container text-on-surface-variant'}`}>
              {key === 'upcoming' ? upcoming.length : past.length}
            </span>
          </button>
        ))}
      </div>

      {loading && <Loader label="Loading your bookings..." />}
      {!loading && error && <ErrorState title="Couldn't load bookings" message={error} onRetry={fetchBookings} />}
      {!loading && !error && displayed.length === 0 && (
        <EmptyState
          icon={activeTab === 'upcoming' ? 'directions_car' : 'history'}
          title={activeTab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings'}
          description={
            activeTab === 'upcoming'
              ? 'Book your next ride and get travelling!'
              : 'Your completed and cancelled bookings will appear here.'
          }
          actionLabel={activeTab === 'upcoming' ? 'Find a ride' : undefined}
          onAction={activeTab === 'upcoming' ? () => navigate('/search') : undefined}
        />
      )}
      {!loading && !error && displayed.length > 0 && (
        <div className="space-y-4">
          {displayed.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancel={activeTab === 'upcoming' ? handleCancel : undefined}
              onReview={activeTab === 'past' ? setReviewTarget : undefined}
            />
          ))}
        </div>
      )}

      {reviewTarget && (
        <ReviewModal
          isOpen
          onClose={() => setReviewTarget(null)}
          rideId={reviewTarget.rideId}
          targetUserId={reviewTarget.ride?.driver?.id}
          targetUserName={reviewTarget.ride?.driver?.fullName}
          onSuccess={fetchBookings}
        />
      )}
    </div>
  );
}
