import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import { Button } from '../components/common/Button';
import { Loader } from '../components/common/Loader';
import { extractApiError } from '../utils/formatters';
import { CheckCircle2, XCircle, MailWarning } from 'lucide-react';
import logoImg from '../assets/images/logo.png';

/**
 * Handles the email verification redirect (`/verify-email?token=...`).
 * Automatically confirms the token on mount and offers a resend fallback.
 */
export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [state, setState] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      try {
        // TODO [SPRING BOOT]: Confirm email via verification token | POST /api/auth/verify-email?token=... | response: { message }
        const res = await authService.verifyEmail(token);
        if (!active) return;
        setMessage(res?.message || 'Email verified successfully');
        setState('success');
        toast.success('Email verified!');
      } catch (error) {
        if (!active) return;
        setMessage(extractApiError(error, 'This verification link is invalid or has expired.'));
        setState('error');
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail) return;
    setResending(true);
    try {
      // TODO [SPRING BOOT]: Resend verification email | POST /api/auth/resend-verification | request: { email } | response: { message }
      await authService.resendVerification(resendEmail);
      toast.success('If the account exists, a new verification email has been sent.');
      setResendEmail('');
    } catch (error) {
      toast.error(extractApiError(error, 'Could not resend the verification email.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="text-center mb-8">
        <Link to="/" className="inline-flex items-center gap-2 justify-center mb-6">
          <img src={logoImg} alt="Enroute" className="h-12 w-auto object-contain" />
        </Link>
        <h1 className="font-editorial text-3xl font-medium text-primary">Email verification</h1>
      </div>

      <div className="bg-surface-container-lowest rounded-3xl border border-brand-border shadow-card p-8 text-center">
        {state === 'verifying' && <Loader label="Verifying your email..." />}

        {state === 'success' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-semibold text-on-surface mb-2">You&apos;re all set</h2>
            <p className="text-sm text-on-surface-variant mb-6">{message}</p>
            <Link to="/login">
              <Button variant="primary" className="w-full">
                Continue to sign in
              </Button>
            </Link>
          </>
        )}

        {state === 'error' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-error-container text-error flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-semibold text-on-surface mb-2">Verification failed</h2>
            <p className="text-sm text-on-surface-variant mb-6">{message}</p>
            <form onSubmit={handleResend} className="space-y-3 text-left">
              <input
                type="email"
                required
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full rounded-xl bg-surface-container-low border border-brand-border px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
              <Button type="submit" variant="outline" loading={resending} className="w-full">
                Resend verification email
              </Button>
            </form>
          </>
        )}

        {state === 'missing' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center mx-auto mb-4">
              <MailWarning className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-semibold text-on-surface mb-2">Verification link missing</h2>
            <p className="text-sm text-on-surface-variant mb-6">
              Open the link from your verification email, or request a new one below.
            </p>
            <form onSubmit={handleResend} className="space-y-3 text-left">
              <input
                type="email"
                required
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full rounded-xl bg-surface-container-low border border-brand-border px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
              <Button type="submit" variant="outline" loading={resending} className="w-full">
                Resend verification email
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
