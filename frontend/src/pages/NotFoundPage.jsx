import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-5 text-center">
      <div className="w-24 h-24 rounded-3xl bg-brand-pill flex items-center justify-center mb-6">
        <span className="font-editorial text-5xl font-medium text-primary/40">?</span>
      </div>
      <h1 className="font-editorial text-6xl font-medium text-primary mb-3">404</h1>
      <h2 className="text-2xl font-semibold text-on-surface mb-3">Page not found</h2>
      <p className="text-on-surface-variant max-w-md mb-8 leading-relaxed">
        The page you're looking for has taken a different route. Let's get you back on track.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <Link to="/">
          <Button variant="primary" size="lg">
            <span className="material-symbols-outlined text-[18px]">home</span>
            Back to home
          </Button>
        </Link>
        <Link to="/search">
          <Button variant="secondary" size="lg">
            <span className="material-symbols-outlined text-[18px]">search</span>
            Find a ride
          </Button>
        </Link>
      </div>
    </div>
  );
}
