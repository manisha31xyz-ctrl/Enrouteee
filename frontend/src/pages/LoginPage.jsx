import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { extractApiError } from '../utils/formatters';
import { Eye, EyeOff, Mail, Lock } from 'lucide-react';
import logoImg from '../assets/images/logo.png';

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    try {
      // TODO [SPRING BOOT]: Validate credentials and return JWT + user | POST /api/auth/login | request: { email, password } | response: { token, refreshToken, user }
      await login(data);
      toast.success('Welcome back!');
      navigate('/');
    } catch (error) {
      toast.error(extractApiError(error, 'Invalid email or password.'));
    }
  };

  return (
    <div className="w-full max-w-md">
      {/* Header */}
      <div className="text-center mb-8">
        <Link to="/" className="inline-flex items-center gap-2 justify-center mb-6">
          <img src={logoImg} alt="Enroute" className="h-12 w-auto object-contain" />
        </Link>
        <h1 className="font-editorial text-3xl font-medium text-primary">Welcome back</h1>
        <p className="text-sm text-on-surface-variant mt-1">Sign in to your account</p>
      </div>

      <div className="bg-surface-container-lowest rounded-3xl border border-brand-border shadow-card p-8">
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

          <div className="relative">
            <Input
              label="Password"
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              icon={<Lock className="w-4 h-4" />}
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

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
            Sign in
          </Button>

          <div className="text-right">
            <Link
              to="/forgot-password"
              className="text-sm text-on-surface-variant hover:text-primary transition-colors"
            >
              Forgot password?
            </Link>
          </div>
        </form>

        <div className="mt-6 text-center text-sm text-on-surface-variant">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-primary font-semibold hover:underline">
            Create one
          </Link>
        </div>
      </div>
    </div>
  );
}
