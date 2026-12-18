import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, ShieldAlert, UserCheck } from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal, TiltSurface } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel } from '@/components/ui/Panel';
import { DEMO_ACCOUNTS } from '@/data/mock/users';
import { forgotPasswordSchema, loginSchema } from '@/schemas/forms';
import { authService } from '@/services/authService';

type LoginValues = z.infer<typeof loginSchema>;
type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export function LoginPage() {
  const { login, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [authError, setAuthError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotMsg, setForgotMsg] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const forgotForm = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const fillDemo = (role: 'student' | 'admin') => {
    const acct = DEMO_ACCOUNTS[role];
    setValue('email', acct.email, { shouldValidate: true });
    setValue('password', acct.password, { shouldValidate: true });
    setAuthError('');
  };

  const onSubmit = async (values: LoginValues) => {
    setAuthError('');
    try {
      const session = await login(values);
      showToast({
        title: `Signed in as ${session.user.fullName}`,
        description: `Workspace role: ${session.user.role}`,
        type: 'success',
      });
      const defaultPath = session.user.role === 'admin' ? '/admin' : '/dashboard';
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(from || defaultPath, { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  const onForgotSubmit = async (values: ForgotValues) => {
    const res = await authService.requestPasswordReset(values.email);
    setForgotMsg(res.message);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <EditorialReveal className="w-full max-w-2xl">
        <Panel surface="charcoal" padding="p-0" className="overflow-hidden">
          {/* Top Accent Datum Bar */}
          <div className="border-b border-bordergrey bg-elevated px-6 py-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="acid">Workspace Access</Badge>
              <span className="font-mono text-[11px] uppercase tracking-widest text-ash">
                Mock Authentication
              </span>
            </div>
            <Link to="/register" className="font-mono text-xs text-copper hover:underline">
              Need an account? →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-7 p-6 sm:p-8 border-b md:border-b-0 md:border-r border-bordergrey">
              <h1 className="font-display text-2xl font-bold text-chalk">Sign In</h1>
              <p className="text-xs text-ash mt-1 mb-5">
                Access your preparation analytics, practice modules, and mock interview studio.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded border border-semantic-error/50 bg-semantic-error/10 p-3 text-xs text-semantic-error"
                  >
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                <Input
                  label="Email Address"
                  type="email"
                  placeholder="student@prep-system.demo"
                  leftIcon={<Mail className="h-4 w-4" />}
                  error={errors.email?.message}
                  {...register('email')}
                />

                <Input
                  label="Password"
                  type="password"
                  placeholder="Enter password"
                  leftIcon={<Lock className="h-4 w-4" />}
                  error={errors.password?.message}
                  {...register('password')}
                />

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-ash cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-bordergrey bg-carbon text-acidtext accent-acidtext"
                      {...register('rememberMe')}
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMsg('');
                      setForgotOpen(true);
                    }}
                    className="font-mono text-copper hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                <Button type="submit" variant="acid" size="lg" className="w-full" loading={loading}>
                  Sign In to Workspace
                </Button>
              </form>
            </div>

            {/* Demo Credentials Panel */}
            <div className="md:col-span-5 p-6 sm:p-7 bg-carbon/60 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-copper">
                  Quick Demo Autofill
                </p>
                <p className="text-xs text-ash leading-relaxed">
                  Select a demonstration account below to populate credentials automatically.
                </p>

                <TiltSurface intensity={7}>
                  <button
                    type="button"
                    onClick={() => fillDemo('student')}
                    className="w-full text-left rounded border border-bordergrey bg-elevated dark:bg-charcoal p-3 hover:border-acidtext transition-colors"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-acidtext">
                      <UserCheck className="h-3.5 w-3.5" /> Student Demo
                    </div>
                    <p className="font-mono text-[11px] text-chalk mt-1 truncate">{DEMO_ACCOUNTS.student.email}</p>
                    <p className="font-mono text-[11px] text-ash">{DEMO_ACCOUNTS.student.password}</p>
                  </button>
                </TiltSurface>

                <TiltSurface intensity={7}>
                  <button
                    type="button"
                    onClick={() => fillDemo('admin')}
                    className="w-full text-left rounded border border-bordergrey bg-charcoal p-3 hover:border-copper transition-colors"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-copper">
                      <UserCheck className="h-3.5 w-3.5" /> Admin Demo
                    </div>
                    <p className="font-mono text-[11px] text-chalk mt-1 truncate">{DEMO_ACCOUNTS.admin.email}</p>
                    <p className="font-mono text-[11px] text-ash">{DEMO_ACCOUNTS.admin.password}</p>
                  </button>
                </TiltSurface>
              </div>

              <p className="font-mono text-[10px] text-ash border-t border-bordergrey pt-3">
                Note: Local mock authentication is for academic frontend demonstration only.
              </p>
            </div>
          </div>
        </Panel>
      </EditorialReveal>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password Recovery (Simulation)"
        subtitle="Demonstrates recovery validation without an email server."
      >
        {forgotMsg ? (
          <div className="space-y-4">
            <p className="text-sm text-chalk">{forgotMsg}</p>
            <Button variant="acid" onClick={() => setForgotOpen(false)}>Close</Button>
          </div>
        ) : (
          <form onSubmit={forgotForm.handleSubmit(onForgotSubmit)} className="space-y-4">
            <Input
              label="Account Email"
              type="email"
              placeholder="student@prep-system.demo"
              error={forgotForm.formState.errors.email?.message}
              {...forgotForm.register('email')}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setForgotOpen(false)}>Cancel</Button>
              <Button type="submit" variant="acid">Simulate Recovery</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
