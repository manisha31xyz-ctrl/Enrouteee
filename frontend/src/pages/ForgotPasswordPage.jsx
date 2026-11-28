import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { extractApiError } from '../utils/formatters';
import { Mail, ArrowLeft, MailCheck } from 'lucide-react';
import logoImg from '../assets/images/logo.png';

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
});

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    try {
      // TODO [SPRING BOOT]: Send reset link if account exists | POST /api/auth/forgot-password | request: { email } | response: { message }
      await authService.forgotPassword(data);
      setSent(true);
    } catch (error) {
      toast.error(extractApiError(error, 'Could not send the reset link. Please try again.'));
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="text-center mb-8">
        <Link to="/" className="inline-flex items-center gap-2 justify-center mb-6">
          <img src={logoImg} alt="Enroute" className="h-12 w-auto object-contain" />
        </Link>
        <h1 className="font-editorial text-3xl font-medium text-primary">Reset your password</h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Enter your email and we&apos;ll send you a reset link
        </p>
      </div>

      <div className="bg-surface-container-lowest rounded-3xl border border-brand-border shadow-card p-8">
        {sent ? (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center mx-auto mb-4">
              <MailCheck className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-semibold text-on-surface mb-2">Check your inbox</h2>
            <p className="text-sm text-on-surface-variant mb-6 leading-relaxed">
              If an account exists for <span className="font-semibold text-on-surface">{getValues('email')}</span>,
              we&apos;ve sent a link to reset your password. The link expires shortly.
            </p>
            <Link to="/login">
              <Button variant="secondary" className="w-full">
                <ArrowLeft className="w-4 h-4" />
                Back to sign in
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              icon={<Mail className="w-4 h-4" />}
              error={errors.email?.message}
              {...register('email')}
            />
            <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
              Send reset link
            </Button>
            <div className="text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-primary transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
