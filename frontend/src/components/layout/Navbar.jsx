import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  ChevronDown,
  LogOut,
  User,
  Car,
  BookOpen,
  LayoutDashboard,
  Gauge,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import toast from 'react-hot-toast';
import logoImg from '../../assets/images/logo.png';

const NAV_LINKS = [
  { to: '/search', label: 'Find a ride' },
  { to: '/offer', label: 'Offer a ride' },
  { to: '/routes', label: 'Smart routes' },
  { to: '/about', label: 'How it works' },
];

/** Account menu entries, filtered by role. */
const ACCOUNT_LINKS = [
  { to: '/account/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/account/my-bookings', label: 'My bookings', icon: BookOpen, roles: ['PASSENGER', 'BOTH'] },
  { to: '/account/my-rides', label: 'My rides', icon: Car, roles: ['DRIVER', 'BOTH'] },
  { to: '/account/driver/dashboard', label: 'Driver dashboard', icon: Car, roles: ['DRIVER', 'BOTH'] },
  { to: '/account/reliability', label: 'Reliability', icon: Gauge, roles: ['DRIVER', 'BOTH'] },
  { to: '/account/safety', label: 'Safety centre', icon: ShieldCheck },
  { to: '/account/profile', label: 'Profile', icon: User },
];

export function Navbar() {
  const { user, isAuthenticated, isAdmin, hasRole, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setDropdownOpen(false);
    setMobileOpen(false);
    toast.success('You have been signed out.');
    navigate('/');
  };

  const initials = user?.fullName
    ? user.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  const accountLinks = ACCOUNT_LINKS.filter((item) => !item.roles || hasRole(item.roles));

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface/90 backdrop-blur-md shadow-[0_1px_8px_rgba(25,56,43,0.04)]">
      <div className="h-20 max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 group">
            <img src={logoImg} alt="Enroute" className="h-9 w-auto object-contain" />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6 ml-4" aria-label="Main navigation">
            {NAV_LINKS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  isActive
                    ? 'text-primary font-semibold text-sm'
                    : 'text-on-surface-variant hover:text-on-surface transition-colors text-sm font-semibold'
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          {!isAuthenticated ? (
            <>
              <Link
                to="/login"
                className="hidden sm:inline-flex text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors px-3 py-2"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center bg-secondary-container text-on-secondary-fixed hover:bg-secondary-fixed-dim text-sm font-semibold px-5 py-2.5 rounded-full transition-all shadow-subtle"
              >
                Get started
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/offer"
                className="hidden sm:inline-flex items-center justify-center bg-secondary-container text-on-secondary-fixed hover:bg-secondary-fixed-dim text-sm font-semibold px-5 py-2.5 rounded-full transition-all shadow-subtle"
              >
                Offer a ride
              </Link>

              {/* User menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen((v) => !v)}
                  aria-expanded={dropdownOpen}
                  aria-label="Account menu"
                  className="flex items-center gap-2 bg-surface-container-lowest py-1.5 pl-2 pr-3 rounded-full shadow-subtle hover:bg-surface-container-low transition-colors"
                >
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName || 'Profile'}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary text-xs font-bold">
                      {initials}
                    </div>
                  )}
                  <span className="hidden lg:block text-sm font-semibold text-on-surface max-w-24 truncate">
                    {user?.fullName?.split(' ')[0]}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-on-surface-variant transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {dropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setDropdownOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 top-full mt-2 w-60 bg-surface-container-lowest rounded-2xl border border-brand-border shadow-modal z-20 py-2 overflow-hidden">
                      <div className="px-4 py-3 border-b border-brand-border">
                        <p className="text-sm font-semibold text-primary">{user?.fullName}</p>
                        <p className="text-xs text-on-surface-variant truncate">{user?.email}</p>
                      </div>

                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-secondary hover:bg-surface-container-low transition-colors"
                        >
                          <ShieldAlert className="w-4 h-4" />
                          Admin console
                        </Link>
                      )}

                      {accountLinks.map(({ to, icon: Icon, label }) => (
                        <Link
                          key={to}
                          to={to}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-on-surface hover:bg-surface-container-low transition-colors"
                        >
                          <span className="text-on-surface-variant"><Icon className="w-4 h-4" /></span>
                          {label}
                        </Link>
                      ))}

                      <Link
                        to="/assistant"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-on-surface hover:bg-surface-container-low transition-colors"
                      >
                        <span className="text-on-surface-variant"><Sparkles className="w-4 h-4" /></span>
                        Travel assistant
                      </Link>

                      <div className="border-t border-brand-border mt-1 pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-error hover:bg-error-container/30 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {/* Mobile burger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden p-2 rounded-xl text-on-surface-variant hover:bg-surface-container-low transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-brand-border bg-surface-container-lowest px-5 py-4 space-y-1 max-h-[calc(100vh-5rem)] overflow-y-auto">
          {NAV_LINKS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block py-2.5 px-3 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-brand-pill text-primary'
                    : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
          {!isAuthenticated ? (
            <div className="pt-3 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block text-center py-2.5 px-3 rounded-full text-sm font-semibold text-on-surface border border-brand-border"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="block text-center py-2.5 px-3 rounded-full text-sm font-semibold bg-secondary-container text-on-secondary-fixed"
              >
                Get started
              </Link>
            </div>
          ) : (
            <div className="pt-3 border-t border-brand-border mt-3 space-y-1">
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2.5 px-3 rounded-xl text-sm font-semibold text-secondary hover:bg-surface-container-low transition-colors"
                >
                  Admin console
                </Link>
              )}
              {accountLinks.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className="block py-2.5 px-3 rounded-xl text-sm font-semibold text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
                >
                  {label}
                </Link>
              ))}
              <Link
                to="/assistant"
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 px-3 rounded-xl text-sm font-semibold text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
              >
                Travel assistant
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full text-left py-2.5 px-3 rounded-xl text-sm font-semibold text-error hover:bg-error-container/20 transition-colors mt-1"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
