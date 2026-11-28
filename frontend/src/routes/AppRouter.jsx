import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout, AccountLayout, AuthLayout } from '../components/layout/Layouts';
import { ProtectedRoute, PublicOnlyRoute, RoleGuard } from './ProtectedRoute';
import { Loader } from '../components/common/Loader';
import { Suspense } from 'react';

// Public pages
import HomePage from '../pages/HomePage';
import SearchPage from '../pages/SearchPage';
import RideDetailsPage from '../pages/RideDetailsPage';
import AboutPage from '../pages/AboutPage';
import ContactPage from '../pages/ContactPage';
import SmartRoutesPage from '../pages/SmartRoutesPage';
import SharedTrackingPage from '../pages/SharedTrackingPage';
import NotFoundPage from '../pages/NotFoundPage';

// Auth pages
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import VerifyEmailPage from '../pages/VerifyEmailPage';

// Protected ride pages
import OfferRidePage from '../pages/OfferRidePage';
import EditRidePage from '../pages/EditRidePage';
import BookSeatPage from '../pages/BookSeatPage';
import BookingConfirmationPage from '../pages/BookingConfirmationPage';
import TrackingPage from '../pages/TrackingPage';
import AssistantPage from '../pages/AssistantPage';

// Account pages
import DashboardPage from '../pages/account/DashboardPage';
import DriverDashboardPage from '../pages/account/DriverDashboardPage';
import DriverVerificationPage from '../pages/account/DriverVerificationPage';
import ReliabilityPage from '../pages/account/ReliabilityPage';
import MyRidesPage from '../pages/account/MyRidesPage';
import MyBookingsPage from '../pages/account/MyBookingsPage';
import ProfilePage from '../pages/account/ProfilePage';
import SafetyCenterPage from '../pages/account/SafetyCenterPage';

// Admin console
import AdminLayout from '../pages/admin/AdminLayout';
import AdminOverviewPage from '../pages/admin/AdminOverviewPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import AdminVerificationsPage from '../pages/admin/AdminVerificationsPage';
import AdminRidesPage from '../pages/admin/AdminRidesPage';
import AdminBookingsPage from '../pages/admin/AdminBookingsPage';
import AdminReviewsPage from '../pages/admin/AdminReviewsPage';
import AdminDisputesPage from '../pages/admin/AdminDisputesPage';
import AdminSafetyPage from '../pages/admin/AdminSafetyPage';
import AdminAuditPage from '../pages/admin/AdminAuditPage';

function PageLoader() {
  return <Loader fullPage label="Loading page..." />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public routes with main layout (navbar + footer) */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/rides/:id" element={<RideDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            {/* Read-only shared trip view — open to anyone with the link */}
            <Route path="/track/:token" element={<SharedTrackingPage />} />
          </Route>

          {/* Auth routes (centered card layout, no navbar) */}
          <Route element={<AuthLayout />}>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
          </Route>

          {/* Protected routes — require login */}
          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/offer" element={<OfferRidePage />} />
            <Route path="/routes" element={<SmartRoutesPage />} />
            <Route path="/rides/:id/edit" element={<EditRidePage />} />
            <Route path="/rides/:id/book" element={<BookSeatPage />} />
            <Route path="/rides/:id/track" element={<TrackingPage />} />
            <Route path="/bookings/:id/confirmation" element={<BookingConfirmationPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
          </Route>

          {/* Protected account routes */}
          <Route
            element={
              <ProtectedRoute>
                <AccountLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/account" element={<Navigate to="/account/dashboard" replace />} />
            <Route path="/account/dashboard" element={<DashboardPage />} />
            <Route path="/account/profile" element={<ProfilePage />} />
            <Route path="/account/my-rides" element={<MyRidesPage />} />
            <Route path="/account/my-bookings" element={<MyBookingsPage />} />
            <Route path="/account/safety" element={<SafetyCenterPage />} />
            <Route
              path="/account/driver/dashboard"
              element={
                <RoleGuard allowedRoles={['DRIVER', 'BOTH']}>
                  <DriverDashboardPage />
                </RoleGuard>
              }
            />
            <Route
              path="/account/driver/verification"
              element={
                <RoleGuard allowedRoles={['DRIVER', 'BOTH']}>
                  <DriverVerificationPage />
                </RoleGuard>
              }
            />
            <Route
              path="/account/reliability"
              element={
                <RoleGuard allowedRoles={['DRIVER', 'BOTH']}>
                  <ReliabilityPage />
                </RoleGuard>
              }
            />
          </Route>

          {/* Admin console — authorization enforced by backend + AdminLayout guard */}
          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/admin" element={<AdminOverviewPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/verifications" element={<AdminVerificationsPage />} />
            <Route path="/admin/rides" element={<AdminRidesPage />} />
            <Route path="/admin/bookings" element={<AdminBookingsPage />} />
            <Route path="/admin/reviews" element={<AdminReviewsPage />} />
            <Route path="/admin/disputes" element={<AdminDisputesPage />} />
            <Route path="/admin/safety" element={<AdminSafetyPage />} />
            <Route path="/admin/audit" element={<AdminAuditPage />} />
          </Route>

          {/* 404 */}
          <Route path="*" element={<MainLayout />}>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
