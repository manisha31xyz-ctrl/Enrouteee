import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { AppRouter } from './routes/AppRouter';
import './styles/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <AppRouter />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#022217',
            color: '#ffffff',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSize: '14px',
            fontWeight: '500',
            borderRadius: '14px',
            padding: '12px 16px',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 4px 16px rgba(2, 34, 23, 0.3)',
          },
          success: {
            iconTheme: { primary: '#cef070', secondary: '#022217' },
          },
          error: {
            iconTheme: { primary: '#ffdad6', secondary: '#022217' },
          },
        }}
      />
    </AuthProvider>
  </StrictMode>
);
