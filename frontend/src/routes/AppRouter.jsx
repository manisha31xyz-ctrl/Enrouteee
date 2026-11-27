import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout, AccountLayout, AuthLayout } from '../components/layout/Layouts';
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute';
import { Loader } from '../components/common/Loader';
import { Suspense, lazy } from 'react';

// Public pages
import HomePage from '../pages/HomePage';
import SearchPage from '../pages/SearchPage';
import RideDetailsPage from '../pages/RideDetailsPage';
import AboutPage from '../pages/AboutPage';
import ContactPage from '../pages/ContactPage';
import NotFoundPage from '../pages/NotFoundPage';

// Auth pages
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';

// Protected ride + account pages
import OfferRidePage from '../pages/OfferRidePage';
import EditRidePage from '../pages/EditRidePage';
import BookSeatPage from '../pages/BookSeatPage';
import BookingConfirmationPage from '../pages/BookingConfirmationPage';
import MyRidesPage from '../pages/account/MyRidesPage';
import MyBookingsPage from '../pages/account/MyBookingsPage';
import ProfilePage from '../pages/account/ProfilePage';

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
            <Route path="/rides/:id/edit" element={<EditRidePage />} />
            <Route path="/rides/:id/book" element={<BookSeatPage />} />
            <Route path="/bookings/:id/confirmation" element={<BookingConfirmationPage />} />
          </Route>

          {/* Protected account routes */}
          <Route
            element={
              <ProtectedRoute>
                <AccountLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/account" element={<Navigate to="/account/profile" replace />} />
            <Route path="/account/profile" element={<ProfilePage />} />
            <Route path="/account/my-rides" element={<MyRidesPage />} />
            <Route path="/account/my-bookings" element={<MyBookingsPage />} />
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
