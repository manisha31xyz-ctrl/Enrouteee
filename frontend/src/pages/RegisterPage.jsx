import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Button } from '../components/common/Button';
import { extractApiError } from '../utils/formatters';
import { Eye, EyeOff, Mail, Lock, User, Phone } from 'lucide-react';
import logoImg from '../assets/images/logo.png';

const schema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  phone: z.string().optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must include an uppercase letter')
    .regex(/[0-9]/, 'Must include a number'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  role: z.enum(['PASSENGER', 'DRIVER', 'BOTH'], {
    required_error: 'Please select a role',
  }),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const ROLE_OPTIONS = [
  { value: 'PASSENGER', label: 'Passenger — I want to book rides' },
  { value: 'DRIVER', label: 'Driver — I want to offer seats' },
  { value: 'BOTH', label: 'Both — I want to do both' },
];

export default function RegisterPage() {
  const { register: registerUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ confirmPassword, ...data }) => {
    try {
      // TODO [SPRING BOOT]: Register new user, hash password with BCrypt, assign SPRING_SECURITY role from role field, return JWT | POST /api/auth/register | request: { fullName, email, phone, password, role } | response: { token, refreshToken, user }
      await registerUser(data);
      toast.success('Account created! Welcome to Enroute 🎉');
      navigate('/');
    } catch (error) {
      toast.error(extractApiError(error, 'Registration failed. Please try again.'));
    }
  };

  return (
    <div className="w-full max-w-lg">
      <div className="text-center mb-8">
        <Link to="/" className="inline-flex items-center gap-2 justify-center mb-6">
          <img src={logoImg} alt="Enroute" className="h-12 w-auto object-contain" />
        </Link>
        <h1 className="font-editorial text-3xl font-medium text-primary">Create your account</h1>
        <p className="text-sm text-on-surface-variant mt-1">Join thousands of riders and drivers</p>
      </div>

      <div className="bg-surface-container-lowest rounded-3xl border border-brand-border shadow-card p-8">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <Input
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Jane Smith"
            icon={<User className="w-4 h-4" />}
            error={errors.fullName?.message}
            {...register('fullName')}
          />

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            icon={<Mail className="w-4 h-4" />}
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Phone number (optional)"
            type="tel"
            autoComplete="tel"
            placeholder="+1 234 567 8900"
            icon={<Phone className="w-4 h-4" />}
            error={errors.phone?.message}
            {...register('phone')}
          />

          <Select
            label="I want to"
            placeholder="Select your role..."
            options={ROLE_OPTIONS}
            error={errors.role?.message}
            {...register('role')}
          />

          <div className="relative">
            <Input
              label="Password"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Min. 8 characters"
              icon={<Lock className="w-4 h-4" />}
              hint="At least 8 characters, one uppercase letter, one number"
              error={errors.password?.message}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute right-3 bottom-3 text-on-surface-variant hover:text-primary transition-colors p-1"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <Input
            label="Confirm password"
            type={showPass ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repeat your password"
            icon={<Lock className="w-4 h-4" />}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <p className="text-xs text-on-surface-variant leading-relaxed">
            By creating an account you agree to our{' '}
            <Link to="/about" className="text-primary font-medium hover:underline">Terms of service</Link>{' '}
            and{' '}
            <Link to="/about" className="text-primary font-medium hover:underline">Privacy policy</Link>.
          </p>

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
            Create account
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-on-surface-variant">
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-semibold hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
