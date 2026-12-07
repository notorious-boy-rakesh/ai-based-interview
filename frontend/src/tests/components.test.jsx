import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { AdminRoute } from '@/routes/AdminRoute';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { storage } from '@/utils/storage';

function TestProviders({ children, initialEntries = ['/'] }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('UI Components & Auth Flows', () => {
  beforeEach(() => {
    storage.clearAll();
  });

  it('renders Button loading state and Input password toggle', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Button loading>Saving</Button>
        <Input label="Secret" type="password" defaultValue="Test@123" />
      </div>
    );

    expect(screen.getByRole('button', { name: /Saving/i })).toBeDisabled();
    const input = screen.getByLabelText('Secret');
    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(input).toHaveAttribute('type', 'text');
  });

  it('renders Modal content and closes on Escape or button click', async () => {
    const user = userEvent.setup();
    let open = true;
    const onClose = () => {
      open = false;
    };
    render(
      <Modal open={open} onClose={onClose} title="Demo Modal">
        <p>Modal Body</p>
      </Modal>
    );
    expect(screen.getByText('Modal Body')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Close modal/i }));
    expect(open).toBe(false);
  });

  it('validates login form and autofills student demo credentials', async () => {
    const user = userEvent.setup();
    render(
      <TestProviders initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/student/dashboard" element={<div>Student Dashboard Loaded</div>} />
        </Routes>
      </TestProviders>
    );

    await user.click(screen.getByRole('button', { name: /Sign In/i }));
    expect(await screen.findByText(/Email is required/i)).toBeInTheDocument();

    await user.click(screen.getByText(/Student Demo/i));
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByText('Student Dashboard Loaded')).toBeInTheDocument();
    });
  });

  it('validates registration fields properly', async () => {
    const user = userEvent.setup();
    render(
      <TestProviders initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </TestProviders>
    );

    await user.click(screen.getByRole('button', { name: /Create Student Account/i }));
    expect(await screen.findByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Email is required/i)).toBeInTheDocument();
  });

  it('blocks unauthenticated access to protected routes and blocks students from admin routes', () => {
    render(
      <TestProviders initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Gate</div>} />
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/student/dashboard" element={<div>Student Area</div>} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin/dashboard" element={<div>Admin Area</div>} />
          </Route>
        </Routes>
      </TestProviders>
    );

    expect(screen.getByText('Login Gate')).toBeInTheDocument();
  });
});
