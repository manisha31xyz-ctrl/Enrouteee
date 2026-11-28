import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { rideService } from '../services/rideService';
import { pricingService } from '../services/pricingService';
import { lookupService } from '../services/lookupService';
import { useFetch } from '../hooks/useFetch';
import { CityInput } from '../components/common/CityInput';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Checkbox } from '../components/common/Checkbox';
import { Textarea } from '../components/common/Textarea';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Loader } from '../components/common/Loader';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { extractApiError, formatCurrency } from '../utils/formatters';
import { ArrowLeft, MapPin, Calendar, Clock, Users, DollarSign, Sparkles } from 'lucide-react';

const schema = z.object({
  origin: z.string().min(2, 'Enter the departure city'),
  destination: z.string().min(2, 'Enter the destination'),
  pickupPoint: z.string().optional(),
  dropoffPoint: z.string().optional(),
  departureDate: z.string().min(1, 'Select a departure date'),
  departureTime: z.string().min(1, 'Select a departure time'),
  availableSeats: z.coerce.number().min(1, 'At least 1 seat').max(8, 'Max 8 seats'),
  pricePerSeat: z.coerce.number().min(0, 'Price must be 0 or more'),
  vehicleType: z.string().optional(),
  instantBook: z.boolean().optional(),
  smokingAllowed: z.boolean().optional(),
  petsAllowed: z.boolean().optional(),
  womenOnly: z.boolean().optional(),
  luggageSize: z.enum(['SMALL', 'MEDIUM', 'LARGE']).optional(),
  routeNotes: z.string().optional(),
});

const LUGGAGE_OPTIONS = [
  { value: 'SMALL', label: 'Small — cabin luggage only' },
  { value: 'MEDIUM', label: 'Medium — one checked bag' },
  { value: 'LARGE', label: 'Large — large luggage OK' },
];

function toDateInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

function toTimeInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toTimeString().slice(0, 5);
}

export default function EditRidePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: ride, loading, error, refetch } = useFetch(
    () => rideService.getRideById(id),
    [id]
  );
  const { data: vehicleTypes } = useFetch(() => lookupService.getVehicleTypes(), []);
  const vehicleOptions = Array.isArray(vehicleTypes) ? vehicleTypes : [];

  const [priceSuggestion, setPriceSuggestion] = useState(null);
  const [suggesting, setSuggesting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  // Ask the backend pricing engine to suggest a fare for this existing ride.
  const suggestPrice = async () => {
    setSuggesting(true);
    try {
      const res = await pricingService.suggestForRide(id);
      setPriceSuggestion(res);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not fetch a price suggestion.'));
    } finally {
      setSuggesting(false);
    }
  };

  const applySuggestedPrice = () => {
    if (priceSuggestion?.finalPrice == null) return;
    setValue('pricePerSeat', priceSuggestion.finalPrice, { shouldValidate: true });
    toast.success('Suggested price applied.');
  };

  useEffect(() => {
    if (!ride) return;
    reset({
      origin: ride.origin || '',
      destination: ride.destination || '',
      pickupPoint: ride.pickupPoint || '',
      dropoffPoint: ride.dropoffPoint || '',
      departureDate: toDateInput(ride.departureTime),
      departureTime: toTimeInput(ride.departureTime),
      availableSeats: ride.availableSeats ?? 1,
      pricePerSeat: ride.pricePerSeat ?? 0,
      vehicleType: ride.vehicleType || '',
      instantBook: ride.preferences?.instantBook ?? true,
      smokingAllowed: ride.preferences?.smokingAllowed ?? false,
      petsAllowed: ride.preferences?.petsAllowed ?? false,
      womenOnly: ride.preferences?.womenOnly ?? false,
      luggageSize: ride.preferences?.luggageSize || 'MEDIUM',
      routeNotes: ride.routeNotes || '',
    });
  }, [ride, reset]);

  const onSubmit = async (data) => {
    try {
      const departureISO = new Date(`${data.departureDate}T${data.departureTime}`).toISOString();
      // TODO [SPRING BOOT]: Update an existing ride after verifying the authenticated user is the ride owner | PUT /api/rides/{id} | request: { origin, destination, pickupPoint, dropoffPoint, departureTime, availableSeats, pricePerSeat, vehicleType, instantBook, smokingAllowed, petsAllowed, luggageSize, routeNotes } | response: RideDto
      await rideService.updateRide(id, {
        origin: data.origin,
        destination: data.destination,
        pickupPoint: data.pickupPoint,
        dropoffPoint: data.dropoffPoint,
        departureTime: departureISO,
        availableSeats: data.availableSeats,
        pricePerSeat: data.pricePerSeat,
        vehicleType: data.vehicleType || undefined,
        instantBook: data.instantBook ?? true,
        smokingAllowed: data.smokingAllowed ?? false,
        petsAllowed: data.petsAllowed ?? false,
        womenOnly: data.womenOnly ?? false,
        luggageSize: data.luggageSize,
        routeNotes: data.routeNotes,
      });
      toast.success('Ride updated.');
      navigate(`/rides/${id}`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update ride.'));
    }
  };

  if (loading) return <Loader fullPage label="Loading ride..." />;
  if (error)
    return (
      <div className="max-w-2xl mx-auto px-5 py-16">
        <ErrorState title="Couldn't load ride" message={error} onRetry={refetch} />
      </div>
    );
  if (!ride)
    return (
      <div className="max-w-2xl mx-auto px-5 py-16">
        <EmptyState
          icon="directions_car"
          title="Ride not found"
          description="This ride may have been cancelled or removed."
          actionLabel="My rides"
          onAction={() => navigate('/account/my-rides')}
        />
      </div>
    );

  return (
    <div className="max-w-2xl mx-auto px-5 md:px-8 py-10">
      <Link
        to="/account/my-rides"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to my rides
      </Link>

      <div className="mb-8">
        <h1 className="font-editorial text-4xl font-medium text-primary">Edit ride</h1>
        <p className="text-on-surface-variant mt-1">Update the details of your published ride</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card className="space-y-5">
          <h2 className="font-semibold text-lg text-primary">Route</h2>
          <CityInput
            label="Departure city"
            placeholder="Departure city"
            icon={<MapPin className="w-4 h-4" />}
            error={errors.origin?.message}
            {...register('origin')}
          />
          <CityInput
            label="Destination city"
            placeholder="Destination city"
            icon={<MapPin className="w-4 h-4" />}
            error={errors.destination?.message}
            {...register('destination')}
          />
          <Input
            label="Pickup point (optional)"
            placeholder="e.g. Main station, platform 4"
            error={errors.pickupPoint?.message}
            {...register('pickupPoint')}
          />
          <Input
            label="Drop-off point (optional)"
            placeholder="e.g. Central station"
            error={errors.dropoffPoint?.message}
            {...register('dropoffPoint')}
          />
        </Card>

        <Card className="space-y-5">
          <h2 className="font-semibold text-lg text-primary">Schedule & seats</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input
              label="Departure date"
              type="date"
              icon={<Calendar className="w-4 h-4" />}
              error={errors.departureDate?.message}
              {...register('departureDate')}
            />
            <Input
              label="Departure time"
              type="time"
              icon={<Clock className="w-4 h-4" />}
              error={errors.departureTime?.message}
              {...register('departureTime')}
            />
            <Input
              label="Available seats"
              type="number"
              min={1}
              max={8}
              icon={<Users className="w-4 h-4" />}
              error={errors.availableSeats?.message}
              {...register('availableSeats')}
            />
            <Input
              label="Price per seat (USD)"
              type="number"
              min={0}
              step={0.5}
              icon={<DollarSign className="w-4 h-4" />}
              error={errors.pricePerSeat?.message}
              {...register('pricePerSeat')}
            />
          </div>

          {/* Backend price suggestion for this ride */}
          <div className="rounded-xl border border-brand-border bg-surface-container-low p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-on-surface">
              <Sparkles className="w-4 h-4 text-secondary" />
              Backend price suggestion
            </div>
            <Button type="button" variant="secondary" onClick={suggestPrice} loading={suggesting}>
              Suggest a price
            </Button>
            {priceSuggestion && (
              <div className="rounded-lg bg-surface-container-lowest border border-brand-border p-3 text-sm space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Suggested fare</span>
                  <span className="font-bold text-primary">{formatCurrency(priceSuggestion.finalPrice)}</span>
                </div>
                <div className="text-xs text-on-surface-variant space-y-0.5">
                  <div className="flex justify-between"><span>Base fare</span><span>{formatCurrency(priceSuggestion.basePrice)}</span></div>
                  <div className="flex justify-between"><span>Demand adjustment</span><span>{formatCurrency(priceSuggestion.demandAdjust)}</span></div>
                  <div className="flex justify-between"><span>Route adjustment</span><span>{formatCurrency(priceSuggestion.routeAdjust)}</span></div>
                </div>
                {priceSuggestion.explanation && (
                  <p className="text-xs text-on-surface-variant leading-relaxed">{priceSuggestion.explanation}</p>
                )}
                <Button type="button" size="sm" variant="lime" onClick={applySuggestedPrice}>
                  Use this price
                </Button>
              </div>
            )}
          </div>
        </Card>

        <Card className="space-y-5">
          <h2 className="font-semibold text-lg text-primary">Preferences</h2>

          {vehicleOptions.length > 0 ? (
            <Select
              label="Vehicle type"
              placeholder="Select vehicle type..."
              options={vehicleOptions}
              error={errors.vehicleType?.message}
              {...register('vehicleType')}
            />
          ) : (
            <Input
              label="Vehicle type (optional)"
              placeholder="e.g. Sedan"
              hint="No vehicle types available from the server — enter one manually"
              error={errors.vehicleType?.message}
              {...register('vehicleType')}
            />
          )}

          {[
            { name: 'instantBook', label: 'Allow instant booking', hint: 'Passengers can book without your approval' },
            { name: 'smokingAllowed', label: 'Smoking allowed', hint: 'Allow passengers to smoke' },
            { name: 'petsAllowed', label: 'Pets allowed', hint: 'Allow passengers to bring pets' },
            { name: 'womenOnly', label: 'Women-only ride', hint: 'Only show this ride to women passengers' },
          ].map(({ name, label, hint }) => (
            <Controller
              key={name}
              control={control}
              name={name}
              render={({ field }) => (
                <Checkbox
                  label={label}
                  hint={hint}
                  checked={Boolean(field.value)}
                  onChange={(e) => field.onChange(e.target.checked)}
                />
              )}
            />
          ))}

          <Select label="Luggage allowance" options={LUGGAGE_OPTIONS} {...register('luggageSize')} />

          <Textarea label="Route notes (optional)" rows={3} {...register('routeNotes')} />
        </Card>

        <div className="flex gap-3">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="flex-1"
            onClick={() => navigate('/account/my-rides')}
          >
            Cancel
          </Button>
          <Button type="submit" variant="lime" size="lg" className="flex-1" loading={isSubmitting}>
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}
