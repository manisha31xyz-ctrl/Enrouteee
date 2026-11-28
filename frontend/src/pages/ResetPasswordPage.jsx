import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { extractApiError } from '../utils/formatters';
import { Lock, Eye, EyeOff, ArrowRight, ShieldAlert } from 'lucide-react';
import logoImg from '../assets/images/logo.png';

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be at most 72 characters')
      .regex(/[A-Z]/, 'Must include an uppercase letter')
      .regex(/[0-9]/, 'Must include a number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ newPassword }) => {
    try {
      // TODO [SPRING BOOT]: Reset password via token | POST /api/auth/reset-password | request: { token, newPassword } | response: { message }
      await authService.resetPassword({ token, newPassword });
      toast.success('Password updated. Please sign in.');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(extractApiError(error, 'Could not reset your password. The link may have expired.'));
    }
  };

  const missingToken = !token;

  return (
    <div className="w-full max-w-md">
      <div className="text-center mb-8">
        <Link to="/" className="inline-flex items-center gap-2 justify-center mb-6">
          <img src={logoImg} alt="Enroute" className="h-12 w-auto object-contain" />
        </Link>
        <h1 className="font-editorial text-3xl font-medium text-primary">Set a new password</h1>
        <p className="text-sm text-on-surface-variant mt-1">Choose a strong password for your account</p>
      </div>

      <div className="bg-surface-container-lowest rounded-3xl border border-brand-border shadow-card p-8">
        {missingToken ? (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-2xl bg-error-container text-error flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-semibold text-on-surface mb-2">Invalid reset link</h2>
            <p className="text-sm text-on-surface-variant mb-6 leading-relaxed">
              This password reset link is missing its token. Please request a new link.
            </p>
            <Link to="/forgot-password">
              <Button variant="primary" className="w-full">
                Request a new link
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <div className="relative">
              <Input
                label="New password"
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Min. 8 characters"
                icon={<Lock className="w-4 h-4" />}
                hint="At least 8 characters, one uppercase letter, one number"
                error={errors.newPassword?.message}
                {...register('newPassword')}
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
              label="Confirm new password"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repeat your password"
              icon={<Lock className="w-4 h-4" />}
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
              Update password
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
