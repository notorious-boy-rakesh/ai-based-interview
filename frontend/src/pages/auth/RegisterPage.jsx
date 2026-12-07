import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Calendar, CheckCircle2, GraduationCap, Lock, Mail, ShieldAlert, User } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { registerSchema } from '@/schemas/authSchema';
import { getPasswordStrength } from '@/utils/validators';

export function RegisterPage() {
  const { register: registerUser, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      collegeName: '',
      department: '',
      graduationYear: '2026',
    },
  });

  const passwordVal = watch('password');
  const strength = getPasswordStrength(passwordVal);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const created = await registerUser(values);
      setRegisteredEmail(created.email);
      showToast({
        title: 'Registration Successful',
        description: 'Your local student account has been created. You can now sign in.',
        type: 'success',
      });
    } catch (err) {
      setServerError(err.message || 'Unable to complete registration.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl space-y-5">
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Create Your SkillNex Account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Start tracking your aptitude, coding, SQL, and mock interview readiness.
          </p>
        </div>

        <Card>
          {registeredEmail ? (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Account Created Successfully</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Registered <span className="font-semibold">{registeredEmail}</span> in local demonstration storage.
              </p>
              <Button variant="primary" onClick={() => navigate('/login')}>
                Proceed to Login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
                >
                  <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{serverError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  placeholder="Aarav Sharma"
                  leftIcon={<User className="h-4 w-4" />}
                  error={errors.fullName?.message}
                  {...register('fullName')}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="aarav@college.edu"
                  leftIcon={<Mail className="h-4 w-4" />}
                  error={errors.email?.message}
                  {...register('email')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Input
                    label="Password"
                    type="password"
                    placeholder="Min 8 chars, A-Z, 0-9, symbol"
                    leftIcon={<Lock className="h-4 w-4" />}
                    error={errors.password?.message}
                    {...register('password')}
                  />
                  {passwordVal && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-slate-500">Password strength</span>
                        <span className={`font-semibold ${strength.text}`}>{strength.label}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${strength.color}`}
                          style={{ width: `${(strength.score / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <Input
                  label="Confirm Password"
                  type="password"
                  placeholder="Re-enter password"
                  leftIcon={<Lock className="h-4 w-4" />}
                  error={errors.confirmPassword?.message}
                  {...register('confirmPassword')}
                />
              </div>

              <Input
                label="College / University Name"
                placeholder="National Institute of Technology"
                leftIcon={<Building2 className="h-4 w-4" />}
                error={errors.collegeName?.message}
                {...register('collegeName')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Department"
                  placeholder="Computer Science & Engineering"
                  leftIcon={<GraduationCap className="h-4 w-4" />}
                  error={errors.department?.message}
                  {...register('department')}
                />
                <Input
                  label="Graduation Year"
                  placeholder="2026"
                  leftIcon={<Calendar className="h-4 w-4" />}
                  error={errors.graduationYear?.message}
                  {...register('graduationYear')}
                />
              </div>

              <Button type="submit" variant="primary" className="w-full" loading={loading}>
                Create Student Account
              </Button>
            </form>
          )}
        </Card>

        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
