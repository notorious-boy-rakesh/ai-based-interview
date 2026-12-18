import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeContext';
import { ToastProvider } from '@/app/providers/ToastContext';
import { AppRouter } from '@/app/router/AppRouter';
import { ErrorBoundary } from '@/components/ui/States';
import { ToastViewport } from '@/components/ui/ToastViewport';

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <AppRouter />
              <ToastViewport />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
