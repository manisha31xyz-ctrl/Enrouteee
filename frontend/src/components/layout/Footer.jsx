import { Link } from 'react-router-dom';
import logoImg from '../../assets/images/logo.png';

const FOOTER_LINKS = {
  Company: [
    { label: 'About Enroute', to: '/about' },
    { label: 'How it works', to: '/about#how-it-works' },
    { label: 'Contact', to: '/contact' },
  ],
  Ride: [
    { label: 'Find a ride', to: '/search' },
    { label: 'Offer a ride', to: '/offer' },
    { label: 'Smart routes', to: '/routes' },
  ],
  Account: [
    { label: 'Sign in', to: '/login' },
    { label: 'Register', to: '/register' },
    { label: 'My bookings', to: '/account/my-bookings' },
  ],
  Legal: [
    { label: 'Terms of service', to: '/about' },
    { label: 'Privacy policy', to: '/about' },
  ],
};

export function Footer() {
  return (
    <footer className="bg-primary text-on-primary mt-auto">
      <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-16">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <img src={logoImg} alt="Enroute" className="h-9 w-auto object-contain bg-surface rounded-lg p-1" />
            </Link>
            <p className="text-sm text-on-primary-container leading-relaxed">
              Smart, sustainable carpooling. Find verified rides or offer seats on your commute.
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([heading, links]) => (
            <div key={heading}>
              <h3 className="text-xs font-bold uppercase tracking-widest text-on-primary-container mb-4">
                {heading}
              </h3>
              <ul className="space-y-2">
                {links.map(({ label, to }) => (
                  <li key={label}>
                    <Link
                      to={to}
                      className="text-sm text-on-primary-container hover:text-on-primary transition-colors"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-on-primary-container/20 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-on-primary-container">
            &copy; {new Date().getFullYear()} Enroute. All rights reserved.
          </p>
          <div className="flex items-center gap-1 text-xs text-on-primary-container">
            <span className="material-symbols-outlined text-[14px] text-secondary-container">eco</span>
            Helping reduce CO₂ one shared ride at a time
          </div>
        </div>
      </div>
    </footer>
  );
}
