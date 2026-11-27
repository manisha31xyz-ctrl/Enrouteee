import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

export function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 pt-20">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export function AccountLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-surface-container-low">
      <Navbar />
      <main className="flex-1 pt-20">
        <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-8">
          <Outlet />
        </div>
      </main>
      <Footer />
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
