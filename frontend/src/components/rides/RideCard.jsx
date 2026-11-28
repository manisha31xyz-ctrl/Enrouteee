import { Link, useNavigate } from 'react-router-dom';
import { formatDate, formatTime, formatDuration, formatCurrency } from '../../utils/formatters';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Star, ArrowRight, Clock, Users, Zap, Leaf, ShieldCheck } from 'lucide-react';

/**
 * RideCard – used on the search results page.
 * @param {{ ride: import('../../services/types').RideDto, onClick?: Function }} props
 */
export function RideCard({ ride, onClick }) {
  const navigate = useNavigate();
  const {
    id,
    origin,
    destination,
    departureTime,
    arrivalTime,
    durationMinutes,
    availableSeats,
    pricePerSeat,
    preferences,
    driver,
  } = ride;

  const handleView = () => {
    if (onClick) return onClick(ride);
    navigate(`/rides/${id}`);
  };

  return (
    <article className="bg-surface-container-lowest rounded-2xl border border-brand-border shadow-subtle hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 overflow-hidden group">
      <div className="p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Route + meta */}
          <div className="flex-1 min-w-0">
            {/* Time + route */}
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="text-sm font-bold text-primary">{formatTime(departureTime)}</span>
              <div className="flex-1 flex items-center gap-1 min-w-0">
                <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                <div className="flex-1 h-px bg-gradient-to-r from-primary/40 via-secondary/30 to-transparent" />
                <ArrowRight className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                <div className="flex-1 h-px bg-gradient-to-l from-primary-container/40 via-secondary/20 to-transparent" />
                <div className="w-2 h-2 rounded-sm bg-primary-container shrink-0" />
              </div>
              <span className="text-sm font-bold text-primary">{formatTime(arrivalTime)}</span>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className="font-semibold text-on-surface text-base">{origin}</span>
              <ArrowRight className="w-3.5 h-3.5 text-on-surface-variant shrink-0 mt-0.5" />
              <span className="font-semibold text-on-surface text-base">{destination}</span>
            </div>

            <div className="flex items-center flex-wrap gap-3 text-xs text-on-surface-variant">
              {durationMinutes && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDuration(durationMinutes)}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {availableSeats} seat{availableSeats !== 1 ? 's' : ''} left
              </span>
              {formatDate(departureTime) && (
                <span>{formatDate(departureTime)}</span>
              )}
            </div>

            {/* Badges row */}
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {preferences?.womenOnly && (
                <Badge variant="forest">
                  <ShieldCheck className="w-3 h-3" />
                  Women only
                </Badge>
              )}
              {preferences?.instantBook && (
                <Badge variant="lime">
                  <Zap className="w-3 h-3" />
                  Instant book
                </Badge>
              )}
              {preferences?.smokingAllowed === false && (
                <Badge variant="neutral">No smoking</Badge>
              )}
              {preferences?.petsAllowed && (
                <Badge variant="success">Pets OK</Badge>
              )}
            </div>
          </div>

          {/* Driver + Price */}
          <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-between md:min-w-[140px] gap-4">
            {/* Driver */}
            {driver && (
              <div className="flex items-center gap-2">
                {driver.avatarUrl ? (
                  <img
                    src={driver.avatarUrl}
                    alt={driver.fullName}
                    className="w-9 h-9 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">
                    {(driver.fullName || '?').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold text-on-surface">{driver.fullName}</p>
                  {driver.rating != null && (
                    <p className="flex items-center gap-0.5 text-xs text-on-surface-variant">
                      <Star className="w-3 h-3 fill-secondary text-secondary" />
                      {Number(driver.rating).toFixed(1)}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Price + CTA */}
            <div className="flex flex-col items-end gap-2">
              <div className="text-right">
                <span className="text-xs text-on-surface-variant">per seat</span>
                <p className="text-xl font-bold text-primary">{formatCurrency(pricePerSeat)}</p>
              </div>
              <Button size="sm" onClick={handleView}>
                View ride
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Eco bottom strip */}
      <div className="px-6 py-2 bg-surface-container-low flex items-center gap-1.5 text-xs text-secondary">
        <Leaf className="w-3 h-3" />
        <span>Shared ride reduces solo CO₂ emissions</span>
      </div>
    </article>
  );
}
