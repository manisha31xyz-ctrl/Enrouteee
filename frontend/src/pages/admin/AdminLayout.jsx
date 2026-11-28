import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Badge } from '../../components/common/Badge';
import { ErrorState } from '../../components/common/ErrorState';

/**
 * Relative child paths under `/admin`. The main agent wires these as nested
 * routes (children) of this layout route element.
 */
export const ADMIN_NAV_ITEMS = [
  { to: '', label: 'Overview', icon: 'dashboard', end: true },
  { to: 'users', label: 'Users', icon: 'group', end: false },
  { to: 'verifications', label: 'Verifications', icon: 'verified_user', end: false },
  { to: 'rides', label: 'Rides', icon: 'directions_car', end: false },
  { to: 'bookings', label: 'Bookings', icon: 'confirmation_number', end: false },
  { to: 'reviews', label: 'Reviews', icon: 'star', end: false },
  { to: 'disputes', label: 'Disputes', icon: 'gavel', end: false },
  { to: 'safety', label: 'Safety', icon: 'health_and_safety', end: false },
  { to: 'audit', label: 'Audit log', icon: 'receipt_long', end: false },
];

function navClass({ isActive }) {
  return `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
    isActive
      ? 'bg-primary text-on-primary'
      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
  }`;
}

export default function AdminLayout() {
  const { isAdmin } = useAuth();

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4 py-16">
        <ErrorState
          title="You do not have access"
          message="This admin console is restricted to platform administrators. If you believe this is a mistake, contact the platform owner."
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 shrink-0 border-r border-brand-border bg-surface-container-lowest lg:sticky lg:top-0 lg:h-screen">
        <div className="px-6 py-6 border-b border-brand-border">
          <p className="font-editorial text-2xl font-medium text-primary">Enroute</p>
          <div className="mt-2 flex items-center gap-2">
            <Badge variant="forest">Admin</Badge>
            <span className="text-xs text-on-surface-variant">Console</span>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Admin sections">
          {ADMIN_NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-surface-container-lowest/95 backdrop-blur border-b border-brand-border">
          <div className="px-5 md:px-8 py-4 flex flex-wrap items-center gap-3">
            <Badge variant="forest">Admin</Badge>
            <p className="text-sm text-on-surface-variant">
              Restricted area — every action performed here is recorded in the audit trail.
            </p>
          </div>
          {/* Top scrollable nav (mobile) */}
          <nav
            className="lg:hidden flex items-center gap-1 overflow-x-auto border-t border-brand-border px-3 py-2"
            aria-label="Admin sections"
          >
            {ADMIN_NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="flex-1 px-5 md:px-8 py-8">
          <div className="max-w-[1200px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
