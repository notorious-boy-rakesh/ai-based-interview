import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, ShieldAlert, UserCheck } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { Input } from '@/components/common/Input';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { DEMO_ACCOUNTS } from '@/data/mockUsers';
import { loginSchema } from '@/schemas/authSchema';

export function LoginPage() {
  const { login, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [authError, setAuthError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: true,
    },
  });

  const fillDemoAccount = (type) => {
    const account = DEMO_ACCOUNTS[type];
    setValue('email', account.email, { shouldValidate: true });
    setValue('password', account.password, { shouldValidate: true });
    setAuthError('');
  };

  const onSubmit = async (values) => {
    setAuthError('');
    try {
      const session = await login(values);
      showToast({
        title: `Welcome back, ${session.user.fullName}`,
        description: `Signed in to ${session.user.role} workspace (Frontend Demo).`,
        type: 'success',
      });
      const fallback = session.user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';
      const target = location.state?.from?.pathname || fallback;
      navigate(target, { replace: true });
    } catch (err) {
      setAuthError(err.message || 'Authentication failed.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Sign in to SkillNex</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Access your interview preparation workspace and readiness analytics.
          </p>
        </div>

        <DemoBanner
          title="Local Demo Auth"
          description="Authentication runs locally via mock services and browser storage — not production-secured."
        />

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
              >
                <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <Input
              label="Email Address"
              type="email"
              placeholder="student@skillnex.demo"
              leftIcon={<Mail className="h-4 w-4" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.password?.message}
              {...register('password')}
            />

            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  {...register('rememberMe')}
                />
                <span>Remember me</span>
              </label>
              <Link to="/forgot-password" className="font-medium text-brand-600 dark:text-brand-400 hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Sign In
            </Button>
          </form>

          {/* Quick-fill Demo Credentials */}
          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Demo Credentials (Click to Autofill)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemoAccount('student')}
                className="text-left rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 hover:border-brand-400 dark:hover:border-brand-600 transition-colors"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                  <UserCheck className="h-3.5 w-3.5 text-brand-600" /> Student Demo
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {DEMO_ACCOUNTS.student.email}
                </p>
                <p className="text-[11px] text-slate-400 font-mono">{DEMO_ACCOUNTS.student.password}</p>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('admin')}
                className="text-left rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 hover:border-violet-400 dark:hover:border-violet-600 transition-colors"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                  <UserCheck className="h-3.5 w-3.5 text-violet-600" /> Admin Demo
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {DEMO_ACCOUNTS.admin.email}
                </p>
                <p className="text-[11px] text-slate-400 font-mono">{DEMO_ACCOUNTS.admin.password}</p>
              </button>
            </div>
          </div>
        </Card>

        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          New to SkillNex?{' '}
          <Link to="/register" className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
            Create a student account
          </Link>
        </p>
      </div>
    </div>
  );
}
