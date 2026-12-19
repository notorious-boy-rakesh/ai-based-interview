import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ToastProvider } from '@/app/providers/ToastContext';
import { AdminRoute } from '@/app/router/AdminRoute';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import { StudentRoute } from '@/app/router/StudentRoute';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { storage } from '@/utils/storage';

function Providers({ children, initialEntries = ['/'] }: { children: React.ReactNode; initialEntries?: string[] }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('Component & Navigation Integration', () => {
  beforeEach(() => {
    storage.clearAll();
  });

  it('handles Button loading state and Input password toggle', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Button loading>Submitting</Button>
        <Input label="Passcode" type="password" defaultValue="Test@123" />
      </div>
    );

    expect(screen.getByRole('button', { name: /Submitting/i })).toBeDisabled();
    const input = screen.getByLabelText('Passcode');
    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(input).toHaveAttribute('type', 'text');
  });

  it('renders Modal and fires onClose', async () => {
    const user = userEvent.setup();
    let closed = false;
    render(
      <Modal open onClose={() => { closed = true; }} title="Confirm Dialog">
        <p>Dialog body content</p>
      </Modal>
    );
    expect(screen.getByText('Dialog body content')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Close modal/i }));
    expect(closed).toBe(true);
  });

  it('validates login inputs and authenticates via student demo autofill', async () => {
    const user = userEvent.setup();
    render(
      <Providers initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<div>Student Workspace Loaded</div>} />
        </Routes>
      </Providers>
    );

    await user.click(screen.getByRole('button', { name: /Sign In to Workspace/i }));
    expect(await screen.findByText(/Email is required/i)).toBeInTheDocument();

    await user.click(screen.getByText(/Student Demo/i));
    await user.click(screen.getByRole('button', { name: /Sign In to Workspace/i }));

    await waitFor(() => {
      expect(screen.getByText('Student Workspace Loaded')).toBeInTheDocument();
    });
  });

  it('validates registration form constraints', async () => {
    const user = userEvent.setup();
    render(
      <Providers initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </Providers>
    );

    await user.click(screen.getByRole('button', { name: /Create Candidate Account/i }));
    expect(await screen.findByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Email is required/i)).toBeInTheDocument();
  });

  it('enforces ProtectedRoute, StudentRoute, AdminRoute, and session expiration guards', () => {
    const { unmount } = render(
      <Providers initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<div>Auth Gate</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/protected" element={<div>Protected</div>} />
          </Route>
          <Route element={<StudentRoute />}>
            <Route path="/dashboard" element={<div>Student Portal</div>} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<div>Admin Console</div>} />
          </Route>
        </Routes>
      </Providers>
    );

    expect(screen.getByText('Auth Gate')).toBeInTheDocument();
    unmount();

    // Expired demo session automatically clears and redirects to Auth Gate
    storage.set('auth_session', {
      user: { id: 'usr-stu-01', role: 'student', fullName: 'Aarav', email: 'a@b.c' },
      token: 'expired-tok',
      isDemoAuth: true,
      rememberMe: false,
      authenticatedAt: '2020-01-01T00:00:00Z',
      expiresAt: '2020-01-02T00:00:00Z',
    });

    render(
      <Providers initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Auth Gate</div>} />
          <Route element={<StudentRoute />}>
            <Route path="/dashboard" element={<div>Student Portal</div>} />
          </Route>
        </Routes>
      </Providers>
    );
    expect(screen.getByText('Auth Gate')).toBeInTheDocument();
  });
});
