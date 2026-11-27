import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { rideService } from '../../services/rideService';
import { bookingService } from '../../services/bookingService';
import { MyRideCard } from '../../components/bookings/BookingCard';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Loader } from '../../components/common/Loader';
import { extractApiError } from '../../utils/formatters';

export default function MyRidesPage() {
  const navigate = useNavigate();
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('upcoming');

  const fetchRides = async () => {
    setLoading(true);
    setError(null);
    try {
      // TODO [SPRING BOOT]: Return rides created by authenticated driver with nested booking requests | GET /api/rides/my | request: none (JWT) | response: List<RideDto>
      const data = await rideService.getMyRides();
      setRides(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRides(); }, []);

  const handleCancel = async (ride) => {
    if (!window.confirm(`Cancel your ride from ${ride.origin} to ${ride.destination}?`)) return;
    try {
      // TODO [SPRING BOOT]: Cancel ride and notify affected passengers | DELETE /api/rides/{id} | request: path param id | response: 204 or { message }
      await rideService.deleteRide(ride.id);
      toast.success('Ride cancelled.');
      fetchRides();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleAccept = async (booking) => {
    try {
      // TODO [SPRING BOOT]: Accept a passenger booking request | PATCH /api/bookings/{id}/accept | request: path param id | response: BookingDto
      await bookingService.acceptBooking(booking.id);
      toast.success('Booking accepted!');
      fetchRides();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleReject = async (booking) => {
    try {
      // TODO [SPRING BOOT]: Reject a passenger booking request | PATCH /api/bookings/{id}/reject | request: path param id | response: BookingDto
      await bookingService.rejectBooking(booking.id);
      toast.success('Booking rejected.');
      fetchRides();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const now = new Date();
  const upcoming = rides.filter(
    (r) => r.status === 'SCHEDULED' && (!r.departureTime || new Date(r.departureTime) > now)
  );
  const past = rides.filter(
    (r) =>
      r.status === 'COMPLETED' ||
      (r.status === 'SCHEDULED' && r.departureTime && new Date(r.departureTime) <= now)
  );
  const canceled = rides.filter((r) => r.status === 'CANCELLED');

  const TABS = [
    { key: 'upcoming', label: 'Upcoming', items: upcoming },
    { key: 'past', label: 'Past', items: past },
    { key: 'canceled', label: 'Canceled', items: canceled },
  ];
  const displayed = TABS.find((t) => t.key === activeTab)?.items || [];

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-editorial text-3xl font-medium text-primary">My rides</h1>
          <p className="text-sm text-on-surface-variant mt-1">Rides you've offered as a driver</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/offer')}
          className="inline-flex items-center gap-1.5 bg-secondary-container text-on-secondary-fixed text-sm font-semibold px-5 py-2.5 rounded-full hover:bg-secondary-fixed-dim transition-colors shadow-subtle"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Offer a ride
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-brand-border mb-6">
        {TABS.map(({ key, label, items }) => (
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
            <span
              className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                activeTab === key ? 'bg-brand-pill text-primary' : 'bg-surface-container text-on-surface-variant'
              }`}
            >
              {items.length}
            </span>
          </button>
        ))}
      </div>

      {loading && <Loader label="Loading your rides..." />}
      {!loading && error && <ErrorState title="Couldn't load rides" message={error} onRetry={fetchRides} />}
      {!loading && !error && displayed.length === 0 && (
        <EmptyState
          icon={activeTab === 'canceled' ? 'cancel' : activeTab === 'past' ? 'history' : 'directions_car'}
          title={
            activeTab === 'upcoming'
              ? 'No upcoming rides'
              : activeTab === 'past'
                ? 'No past rides'
                : 'No canceled rides'
          }
          description={
            activeTab === 'upcoming'
              ? 'Publish your first ride and start sharing the journey. It only takes a minute.'
              : activeTab === 'past'
                ? 'Your completed rides will appear here.'
                : 'Rides you cancel will appear here.'
          }
          actionLabel={activeTab === 'upcoming' ? 'Offer a ride' : undefined}
          onAction={activeTab === 'upcoming' ? () => navigate('/offer') : undefined}
        />
      )}
      {!loading && !error && displayed.length > 0 && (
        <div className="space-y-4">
          {displayed.map((ride) => (
            <MyRideCard
              key={ride.id}
              ride={ride}
              onEdit={activeTab === 'upcoming' ? (r) => navigate(`/rides/${r.id}/edit`) : undefined}
              onCancel={activeTab === 'upcoming' ? handleCancel : undefined}
              onAccept={activeTab === 'upcoming' ? handleAccept : undefined}
              onReject={activeTab === 'upcoming' ? handleReject : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
