import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { rideService } from '../services/rideService';
import { pricingService } from '../services/pricingService';
import { lookupService } from '../services/lookupService';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import { CityInput } from '../components/common/CityInput';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { extractApiError, formatCurrency } from '../utils/formatters';
import { MapPin, Calendar, Clock, Users, DollarSign, ChevronRight, ShieldCheck, Sparkles, X } from 'lucide-react';

const schema = z.object({
  origin: z.string().min(2, 'Enter your departure city'),
  destination: z.string().min(2, 'Enter your destination'),
  pickupPoint: z.string().optional(),
  dropoffPoint: z.string().optional(),
  departureDate: z.string().min(1, 'Select a departure date'),
  departureTime: z.string().min(1, 'Select a departure time'),
  availableSeats: z.coerce.number().min(1, 'At least 1 seat').max(8, 'Max 8 seats'),
  pricePerSeat: z.coerce.number().min(0, 'Price must be 0 or more'),
  instantBook: z.boolean().optional(),
  smokingAllowed: z.boolean().optional(),
  petsAllowed: z.boolean().optional(),
  womenOnly: z.boolean().optional(),
  luggageSize: z.enum(['SMALL', 'MEDIUM', 'LARGE']).optional(),
  vehicleType: z.string().optional(),
  routeNotes: z.string().optional(),
  distanceMiles: z.string().optional(),
  originLat: z.string().optional(),
  originLng: z.string().optional(),
  destLat: z.string().optional(),
  destLng: z.string().optional(),
});

const LUGGAGE_OPTIONS = [
  { value: 'SMALL', label: 'Small — cabin luggage only' },
  { value: 'MEDIUM', label: 'Medium — one checked bag' },
  { value: 'LARGE', label: 'Large — large luggage OK' },
];

const STEP_LABELS = ['Route', 'Schedule', 'Preferences', 'Review'];

function StepDots({ current, total }) {
  return (
    <div className="flex items-center gap-2 justify-center mb-8">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={`h-1.5 rounded-full transition-all ${i === current ? 'w-8 bg-primary' : i < current ? 'w-4 bg-secondary-container' : 'w-4 bg-surface-container-high'}`}
        />
      ))}
    </div>
  );
}

export default function OfferRidePage() {
  const { isAuthenticated, hasRole } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [priceSuggestion, setPriceSuggestion] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const { data: vehicleTypes } = useFetch(() => lookupService.getVehicleTypes(), []);
  const vehicleOptions = Array.isArray(vehicleTypes) ? vehicleTypes : [];

  const { register, handleSubmit, control, watch, getValues, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      availableSeats: 2,
      pricePerSeat: 0,
      instantBook: true,
      smokingAllowed: false,
      petsAllowed: false,
      womenOnly: false,
      luggageSize: 'MEDIUM',
    },
  });

  const watchedValues = watch(['origin', 'destination', 'departureDate', 'departureTime', 'availableSeats', 'pricePerSeat', 'distanceMiles']);

  // Ask the backend pricing engine for a fair price (never computed on the client).
  const suggestPrice = async () => {
    const values = getValues();
    const distance = Number(values.distanceMiles);
    if (!distance || distance <= 0) {
      toast.error('Enter an estimated trip distance (miles) first.');
      return;
    }
    setSuggesting(true);
    try {
      const seats = Number(values.availableSeats) || 1;
      const res = await pricingService.estimate({
        distanceMiles: distance,
        seatsAvailable: seats,
        totalSeats: seats,
        womenOnly: !!values.womenOnly,
      });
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

  const num = (v) => {
    if (v === '' || v === undefined || v === null) return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const departureISO = new Date(`${data.departureDate}T${data.departureTime}`).toISOString();
      // TODO [SPRING BOOT]: Create new ride (requires DRIVER or BOTH role) | POST /api/rides | request: { origin, destination, pickupPoint, dropoffPoint, departureTime, availableSeats, pricePerSeat, instantBook, smokingAllowed, petsAllowed, luggageSize, routeNotes } | response: RideDto
      const ride = await rideService.createRide({
        origin: data.origin,
        destination: data.destination,
        pickupPoint: data.pickupPoint,
        dropoffPoint: data.dropoffPoint,
        departureTime: departureISO,
        availableSeats: data.availableSeats,
        pricePerSeat: data.pricePerSeat,
        instantBook: data.instantBook ?? true,
        smokingAllowed: data.smokingAllowed ?? false,
        petsAllowed: data.petsAllowed ?? false,
        womenOnly: data.womenOnly ?? false,
        luggageSize: data.luggageSize,
        vehicleType: data.vehicleType || undefined,
        routeNotes: data.routeNotes,
        originLat: num(data.originLat),
        originLng: num(data.originLng),
        destLat: num(data.destLat),
        destLng: num(data.destLng),
      });
      toast.success('Your ride has been published! 🚗');
      navigate(`/rides/${ride.id}`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to publish ride.'));
    } finally {
      setSubmitting(false);
    }
  };

  const goNext = () => setStep((s) => Math.min(s + 1, 3));
  const goBack = () => setStep((s) => Math.max(s - 1, 0));

  return (
    <div className="max-w-2xl mx-auto px-5 py-10">
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary mb-2">
          <span className="material-symbols-outlined text-[15px]">directions_car</span>
          Offer a ride
        </div>
        <h1 className="font-editorial text-4xl font-medium text-primary">
          Share your journey
        </h1>
        <p className="text-on-surface-variant mt-1">
          Help fellow travellers and split the cost — step {step + 1} of {STEP_LABELS.length}
        </p>
      </div>

      <StepDots current={step} total={STEP_LABELS.length} />

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {/* Step 0: Route */}
        {step === 0 && (
          <Card className="space-y-5">
            <div>
              <h2 className="font-semibold text-xl text-primary mb-1">Route</h2>
              <p className="text-sm text-on-surface-variant">Where are you departing from and heading to?</p>
            </div>
            <CityInput label="Departure city" placeholder="Departure city" icon={<MapPin className="w-4 h-4" />} error={errors.origin?.message} {...register('origin')} />
            <CityInput label="Destination city" placeholder="Destination city" icon={<MapPin className="w-4 h-4" />} error={errors.destination?.message} {...register('destination')} />
            <Input label="Pickup point (optional)" placeholder="e.g. Caltrain Station, 4th & King" error={errors.pickupPoint?.message} {...register('pickupPoint')} />
            <Input label="Drop-off point (optional)" placeholder="e.g. Union Station" error={errors.dropoffPoint?.message} {...register('dropoffPoint')} />

            <details className="rounded-xl border border-brand-border bg-surface-container-low px-4 py-3">
              <summary className="cursor-pointer text-sm font-semibold text-on-surface select-none">
                GPS coordinates (optional — improves route &amp; pricing accuracy)
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <Input label="Origin latitude" type="number" step="any" placeholder="e.g. 37.7749" {...register('originLat')} />
                <Input label="Origin longitude" type="number" step="any" placeholder="e.g. -122.4194" {...register('originLng')} />
                <Input label="Destination latitude" type="number" step="any" placeholder="e.g. 34.0522" {...register('destLat')} />
                <Input label="Destination longitude" type="number" step="any" placeholder="e.g. -118.2437" {...register('destLng')} />
              </div>
            </details>

            <div className="pt-2">
              <Button type="button" size="lg" className="w-full" onClick={goNext}>
                Next: Schedule <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        )}

        {/* Step 1: Schedule */}
        {step === 1 && (
          <Card className="space-y-5">
            <div>
              <h2 className="font-semibold text-xl text-primary mb-1">Schedule</h2>
              <p className="text-sm text-on-surface-variant">When are you leaving?</p>
            </div>
            <Input label="Departure date" type="date" icon={<Calendar className="w-4 h-4" />} error={errors.departureDate?.message} {...register('departureDate')} />
            <Input label="Departure time" type="time" icon={<Clock className="w-4 h-4" />} error={errors.departureTime?.message} {...register('departureTime')} />
            <Input label="Available seats" type="number" min={1} max={8} icon={<Users className="w-4 h-4" />} error={errors.availableSeats?.message} {...register('availableSeats')} />
            <Input label="Price per seat (USD)" type="number" min={0} step={0.5} icon={<DollarSign className="w-4 h-4" />} error={errors.pricePerSeat?.message} {...register('pricePerSeat')} />

            {/* Backend price suggestion */}
            <div className="rounded-xl border border-brand-border bg-surface-container-low p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-on-surface">
                <Sparkles className="w-4 h-4 text-secondary" />
                Suggested price
              </div>
              <Input
                label="Estimated trip distance (miles)"
                type="number"
                min={0}
                step="any"
                placeholder="e.g. 42"
                hint="Used only to ask the pricing engine — not stored on the ride."
                {...register('distanceMiles')}
              />
              <Button type="button" variant="secondary" onClick={suggestPrice} loading={suggesting} className="w-full">
                Get suggested price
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
                  <Button type="button" size="sm" variant="lime" className="w-full mt-1" onClick={applySuggestedPrice}>
                    Use this price
                  </Button>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="secondary" size="lg" className="flex-1" onClick={goBack}>Back</Button>
              <Button type="button" size="lg" className="flex-1" onClick={goNext}>Next: Preferences <ChevronRight className="w-4 h-4" /></Button>
            </div>
          </Card>
        )}

        {/* Step 2: Preferences */}
        {step === 2 && (
          <Card className="space-y-5">
            <div>
              <h2 className="font-semibold text-xl text-primary mb-1">Preferences</h2>
              <p className="text-sm text-on-surface-variant">Set rules and details for your ride</p>
            </div>

            {/* Toggle switches */}
            {[
              { name: 'instantBook', label: 'Allow instant booking', hint: 'Passengers can book without waiting for your approval' },
              { name: 'smokingAllowed', label: 'Smoking allowed', hint: 'Allow passengers to smoke in your vehicle' },
              { name: 'petsAllowed', label: 'Pets allowed', hint: 'Allow passengers to bring pets' },
              { name: 'womenOnly', label: 'Women-only ride', hint: 'Only show this ride to women passengers' },
            ].map(({ name, label, hint }) => (
              <Controller
                key={name}
                control={control}
                name={name}
                render={({ field }) => (
                  <label className="flex items-start justify-between gap-4 cursor-pointer select-none">
                    <div>
                      <p className="text-sm font-semibold text-on-surface">{label}</p>
                      <p className="text-xs text-on-surface-variant">{hint}</p>
                    </div>
                    <div className="relative shrink-0 mt-0.5">
                      <input type="checkbox" className="sr-only" checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} />
                      <div className={`w-11 h-6 rounded-full transition-colors ${field.value ? 'bg-primary' : 'bg-surface-container-high'}`} />
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${field.value ? 'translate-x-6' : 'translate-x-1'}`} />
                    </div>
                  </label>
                )}
              />
            ))}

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
                hint="No vehicle types returned by the server — enter one manually"
                error={errors.vehicleType?.message}
                {...register('vehicleType')}
              />
            )}

            <Select label="Luggage allowance" options={LUGGAGE_OPTIONS} error={errors.luggageSize?.message} {...register('luggageSize')} />

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant block mb-1.5">Route notes (optional)</label>
              <textarea
                rows={3}
                placeholder="e.g. Direct via I-5, one coffee stop at Buttonwillow"
                className="w-full rounded-xl bg-surface-container-low border border-brand-border px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                {...register('routeNotes')}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="secondary" size="lg" className="flex-1" onClick={goBack}>Back</Button>
              <Button type="button" size="lg" className="flex-1" onClick={goNext}>Review <ChevronRight className="w-4 h-4" /></Button>
            </div>
          </Card>
        )}

        {/* Step 3: Review & submit */}
        {step === 3 && (
          <Card className="space-y-5">
            <div>
              <h2 className="font-semibold text-xl text-primary mb-1">Review & publish</h2>
              <p className="text-sm text-on-surface-variant">Double-check your ride details before publishing</p>
            </div>

            <div className="bg-surface-container-low rounded-xl divide-y divide-brand-border">
              {[
                { label: 'Route', value: `${watchedValues[0] || '—'} → ${watchedValues[1] || '—'}` },
                { label: 'Date', value: watchedValues[2] || '—' },
                { label: 'Time', value: watchedValues[3] || '—' },
                { label: 'Seats', value: watchedValues[4] },
                { label: 'Price per seat', value: formatCurrency(watchedValues[5]) },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between text-sm px-4 py-3">
                  <span className="text-on-surface-variant">{label}</span>
                  <span className="font-semibold text-on-surface">{value}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="secondary" size="lg" className="flex-1" onClick={goBack}>Edit</Button>
              <Button type="submit" size="lg" variant="lime" className="flex-1" loading={submitting}>
                Publish ride 🚗
              </Button>
            </div>
          </Card>
        )}
      </form>
    </div>
  );
}
