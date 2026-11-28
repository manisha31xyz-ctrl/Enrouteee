import { NavLink, Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import AssistantWidget from '../assistant/AssistantWidget';
import { useAuth } from '../../hooks/useAuth';

/**
 * Account section navigation. Items are filtered by the current user's role so
 * passengers never see driver-only entries and vice-versa.
 */
function AccountNav() {
  const { hasRole } = useAuth();

  const items = [
    { to: '/account/dashboard', label: 'Dashboard', icon: 'dashboard', always: true },
    { to: '/account/my-bookings', label: 'My bookings', icon: 'confirmation_number', roles: ['PASSENGER', 'BOTH'] },
    { to: '/account/my-rides', label: 'My rides', icon: 'directions_car', roles: ['DRIVER', 'BOTH'] },
    { to: '/account/driver/dashboard', label: 'Driver', icon: 'local_taxi', roles: ['DRIVER', 'BOTH'] },
    { to: '/account/reliability', label: 'Reliability', icon: 'verified', roles: ['DRIVER', 'BOTH'] },
    { to: '/account/driver/verification', label: 'Verification', icon: 'badge', roles: ['DRIVER', 'BOTH'] },
    { to: '/account/safety', label: 'Safety', icon: 'shield', always: true },
    { to: '/account/profile', label: 'Profile', icon: 'person', always: true },
  ].filter((item) => item.always || hasRole(item.roles));

  return (
    <nav
      aria-label="Account sections"
      className="flex items-center gap-1 overflow-x-auto border-b border-brand-border mb-8 -mx-1 px-1"
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `inline-flex items-center gap-2 whitespace-nowrap px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              isActive
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-primary'
            }`
          }
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {item.icon}
          </span>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 pt-20">
        <Outlet />
      </main>
      <Footer />
      <AssistantWidget />
    </div>
  );
}

export function AccountLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-surface-container-low">
      <Navbar />
      <main className="flex-1 pt-20">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-8">
          <AccountNav />
          <Outlet />
        </div>
      </main>
      <Footer />
      <AssistantWidget />
    </div>
  );
}

export function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-surface via-brand-pill to-surface">
      <div className="flex-1 flex items-center justify-center p-4">
        <Outlet />
      </div>
    </div>
  );
}
