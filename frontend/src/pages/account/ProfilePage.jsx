import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { userService } from '../../services/userService';
import { reviewService } from '../../services/reviewService';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Loader } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';
import { extractApiError } from '../../utils/formatters';
import { Camera, Star, User, Car } from 'lucide-react';

const profileSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email').min(1, 'Email is required'),
  phone: z.string().optional(),
  bio: z.string().max(300, 'Bio max 300 characters').optional(),
  role: z.enum(['PASSENGER', 'DRIVER', 'BOTH']),
});

const vehicleSchema = z.object({
  make: z.string().min(1, 'Enter vehicle make'),
  model: z.string().min(1, 'Enter vehicle model'),
  year: z.coerce.number().min(1900).max(new Date().getFullYear() + 1),
  color: z.string().min(1, 'Enter vehicle color'),
  licensePlate: z.string().min(1, 'Enter license plate'),
  seats: z.coerce.number().min(1).max(9),
});

const ROLE_OPTIONS = [
  { value: 'PASSENGER', label: 'Passenger' },
  { value: 'DRIVER', label: 'Driver' },
  { value: 'BOTH', label: 'Both' },
];

function VerificationBadge({ label, verified }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm ${verified ? 'bg-tertiary-fixed/30 text-on-tertiary-fixed-variant' : 'bg-surface-container text-on-surface-variant'}`}>
      <span className="material-symbols-outlined text-[18px]">{verified ? 'check_circle' : 'radio_button_unchecked'}</span>
      {label}
    </div>
  );
}

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      phone: user?.phone || '',
      bio: user?.bio || '',
      role: user?.role || 'PASSENGER',
    },
  });

  const vehicleForm = useForm({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      make: user?.vehicle?.make || '',
      model: user?.vehicle?.model || '',
      year: user?.vehicle?.year || '',
      color: user?.vehicle?.color || '',
      licensePlate: user?.vehicle?.licensePlate || '',
      seats: user?.vehicle?.seats || 4,
    },
  });

  useEffect(() => {
    if (!user?.id) return;
    setLoadingReviews(true);
    reviewService.getUserReviews(user.id)
      .then((data) => setReviews(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoadingReviews(false));
  }, [user?.id]);

  const onSaveProfile = async (data) => {
    try {
      // TODO [SPRING BOOT]: Update authenticated user profile | PUT /api/users/me | request: { fullName, email, phone, bio, role } | response: UserDto
      const updated = await userService.updateMe(data);
      setUser(updated);
      toast.success('Profile saved!');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save profile.'));
    }
  };

  const onSaveVehicle = async (data) => {
    try {
      // TODO [SPRING BOOT]: Create or update driver vehicle | PUT /api/users/me/vehicle | request: { make, model, year, color, licensePlate, seats } | response: VehicleDto
      const updated = await userService.upsertVehicle(data);
      setUser({ ...user, vehicle: updated });
      toast.success('Vehicle saved!');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save vehicle.'));
    }
  };

  const onAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      // TODO [SPRING BOOT]: Upload avatar image to storage and return new URL | POST /api/users/me/avatar | request: FormData(file) | response: { avatarUrl }
      const { avatarUrl } = await userService.uploadAvatar(file);
      setUser({ ...user, avatarUrl });
      toast.success('Profile photo updated!');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to upload photo.'));
    } finally {
      setUploading(false);
    }
  };

  const initials = user?.fullName
    ? user.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-editorial text-3xl font-medium text-primary">Profile & Verification</h1>
        <p className="text-sm text-on-surface-variant mt-1">Manage your personal info, vehicle, and verification status</p>
      </div>

      {/* Profile banner */}
      <Card className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-8">
        <div className="relative shrink-0">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.fullName || 'Profile'} className="w-24 h-24 rounded-2xl object-cover" />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-3xl font-bold">
              {initials}
            </div>
          )}
          <label className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center cursor-pointer hover:bg-primary-container transition-colors shadow-sm">
            {uploading ? <span className="w-4 h-4 border-2 border-on-primary border-t-transparent rounded-full animate-spin" /> : <Camera className="w-4 h-4" />}
            <input type="file" accept="image/*" className="sr-only" onChange={onAvatarChange} />
          </label>
        </div>
        <div className="flex-1 text-center sm:text-left">
          <h2 className="text-xl font-semibold text-primary">{user?.fullName}</h2>
          <p className="text-sm text-on-surface-variant">{user?.email}</p>
          {avgRating && (
            <div className="flex items-center gap-1 justify-center sm:justify-start mt-1">
              <Star className="w-4 h-4 fill-secondary text-secondary" />
              <span className="text-sm font-semibold text-on-surface">{avgRating}</span>
              <span className="text-xs text-on-surface-variant">({reviews.length} review{reviews.length !== 1 ? 's' : ''})</span>
            </div>
          )}
          <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
            <VerificationBadge label="Email verified" verified={user?.emailVerified} />
            <VerificationBadge label="Phone verified" verified={user?.phoneVerified} />
            <VerificationBadge label="ID verified" verified={user?.idVerified} />
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex border-b border-brand-border mb-6">
        {[
          { key: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
          { key: 'vehicle', label: 'Vehicle', icon: <Car className="w-4 h-4" /> },
          { key: 'reviews', label: `Reviews (${reviews.length})`, icon: <Star className="w-4 h-4" /> },
        ].map(({ key, label, icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${activeTab === key ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
          >
            {icon}{label}
          </button>
        ))}
      </div>

      {/* Profile tab */}
      {activeTab === 'profile' && (
        <Card>
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} noValidate className="space-y-5">
            <Input label="Full name" error={profileForm.formState.errors.fullName?.message} {...profileForm.register('fullName')} />
            <Input label="Email address" type="email" error={profileForm.formState.errors.email?.message} {...profileForm.register('email')} />
            <Input label="Phone number" type="tel" error={profileForm.formState.errors.phone?.message} {...profileForm.register('phone')} />
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant block mb-1.5">Bio (optional)</label>
              <textarea rows={3} maxLength={300} placeholder="Tell other users a bit about yourself..." className="w-full rounded-xl bg-surface-container-low border border-brand-border px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" {...profileForm.register('bio')} />
            </div>
            <Select label="Role" options={ROLE_OPTIONS} error={profileForm.formState.errors.role?.message} {...profileForm.register('role')} />
            <Button type="submit" size="lg" loading={profileForm.formState.isSubmitting} className="w-full sm:w-auto">Save profile</Button>
          </form>
        </Card>
      )}

      {/* Vehicle tab */}
      {activeTab === 'vehicle' && (
        <Card>
          <form onSubmit={vehicleForm.handleSubmit(onSaveVehicle)} noValidate className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Input label="Make" placeholder="e.g. Toyota" error={vehicleForm.formState.errors.make?.message} {...vehicleForm.register('make')} />
              <Input label="Model" placeholder="e.g. Prius" error={vehicleForm.formState.errors.model?.message} {...vehicleForm.register('model')} />
              <Input label="Year" type="number" error={vehicleForm.formState.errors.year?.message} {...vehicleForm.register('year')} />
              <Input label="Color" placeholder="e.g. White" error={vehicleForm.formState.errors.color?.message} {...vehicleForm.register('color')} />
              <Input label="License plate" error={vehicleForm.formState.errors.licensePlate?.message} {...vehicleForm.register('licensePlate')} />
              <Input label="Total seats" type="number" min={1} max={9} error={vehicleForm.formState.errors.seats?.message} {...vehicleForm.register('seats')} />
            </div>
            <Button type="submit" size="lg" loading={vehicleForm.formState.isSubmitting} className="w-full sm:w-auto">Save vehicle</Button>
          </form>
        </Card>
      )}

      {/* Reviews tab */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          {loadingReviews && <Loader label="Loading reviews..." />}
          {!loadingReviews && reviews.length === 0 && (
            <Card className="text-center py-10">
              <Star className="w-10 h-10 text-outline-variant mx-auto mb-3" />
              <p className="font-semibold text-on-surface">No reviews yet</p>
              <p className="text-sm text-on-surface-variant mt-1">Complete rides to start receiving reviews from passengers.</p>
            </Card>
          )}
          {!loadingReviews && reviews.map((review) => (
            <Card key={review.id} padding="p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">
                  {(review.author?.fullName || '?').charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-on-surface">{review.author?.fullName}</p>
                  <div className="flex items-center gap-0.5">
                    {[1,2,3,4,5].map((v) => (
                      <Star key={v} className={`w-3.5 h-3.5 ${v <= review.rating ? 'fill-secondary text-secondary' : 'text-outline-variant'}`} />
                    ))}
                  </div>
                </div>
              </div>
              {review.comment && <p className="text-sm text-on-surface-variant leading-relaxed">{review.comment}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
