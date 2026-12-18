import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Lock, Mail, ShieldAlert, User } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { registerSchema } from '@/schemas/forms';
import { getPasswordStrength } from '@/utils/validators';
import { z } from 'zod';

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerAccount, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const pwdValue = watch('password');
  const strength = getPasswordStrength(pwdValue);

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError('');
    try {
      const created = await registerAccount({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      });
      setRegisteredEmail(created.email);
      showToast({
        title: 'Account Registered',
        description: 'Local demonstration profile created. Sign in to continue.',
        type: 'success',
      });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to register.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Architectural Dossier Rail */}
      <EditorialReveal className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
        <Badge tone="copper">Registration • Step 01</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-chalk leading-tight">
          Initialize your candidate workspace.
        </h1>
        <p className="text-sm text-ash leading-relaxed">
          Create a local learner profile to persist aptitude attempts, coding/SQL submissions, resume reports,
          and mock interview transcripts across sessions.
        </p>

        <div className="border-t border-bordergrey pt-5 space-y-3 text-xs text-ash font-mono">
          <p className="text-chalk uppercase tracking-wider">Password Requirements</p>
          <p>• Minimum 8 characters</p>
          <p>• At least 1 uppercase letter & 1 number</p>
          <p>• At least 1 special symbol</p>
        </div>

        <p className="text-xs text-ash border-l-2 border-copper pl-3">
          Frontend Demonstration Notice: Registrations are stored locally in browser storage and do not transmit to a production server.
        </p>
      </EditorialReveal>

      {/* Right Form Composition */}
      <EditorialReveal delay={0.08} className="lg:col-span-7">
        <Panel surface="charcoal" padding="p-6 sm:p-8">
          {registeredEmail ? (
            <div className="py-8 text-center space-y-4">
              <div className="mx-auto h-12 w-12 rounded bg-semantic-success/15 border border-semantic-success/40 text-semantic-success flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="font-display text-xl font-semibold text-chalk">Registration Complete</h2>
              <p className="text-sm text-ash">
                Profile created for <span className="font-mono text-acidtext font-semibold">{registeredEmail}</span>.
              </p>
              <Button variant="acid" onClick={() => navigate('/login')}>
                Proceed to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded border border-semantic-error/50 bg-semantic-error/10 p-3 text-xs text-semantic-error"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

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
                placeholder="candidate@university.edu"
                leftIcon={<Mail className="h-4 w-4" />}
                error={errors.email?.message}
                {...register('email')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Input
                    label="Password"
                    type="password"
                    placeholder="Create strong password"
                    leftIcon={<Lock className="h-4 w-4" />}
                    error={errors.password?.message}
                    {...register('password')}
                  />
                  {pwdValue && (
                    <div className="mt-2">
                      <div className="flex justify-between font-mono text-[10px] mb-1">
                        <span className="text-ash uppercase">Strength</span>
                        <span className={strength.textColor}>{strength.label}</span>
                      </div>
                      <div className="h-1 w-full bg-carbon rounded-sm overflow-hidden">
                        <div
                          className={`h-full transition-all ${strength.barColor}`}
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

              <label className="flex items-start gap-2.5 text-xs text-ash cursor-pointer pt-1">
                <input
                  type="checkbox"
                  className="mt-0.5 rounded border-bordergrey bg-carbon text-acidtext accent-acidtext focus:ring-acidtext"
                  {...register('acceptTerms')}
                />
                <span>
                  I acknowledge this is an academic frontend demonstration system using simulated evaluations and local browser storage.
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="text-xs text-semantic-error">{errors.acceptTerms.message}</p>
              )}

              <Button type="submit" variant="acid" size="lg" className="w-full" loading={loading}>
                Create Candidate Account
              </Button>
            </form>
          )}
        </Panel>

        <p className="mt-4 text-center text-sm text-ash">
          Already registered?{' '}
          <Link to="/login" className="font-mono text-acidtext hover:underline">
            Sign in here
          </Link>
        </p>
      </EditorialReveal>
    </div>
  );
}
