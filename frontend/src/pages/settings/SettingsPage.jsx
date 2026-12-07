import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bell, Lock, Moon, RotateCcw, Sun } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Input } from '@/components/common/Input';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { changePasswordSchema } from '@/schemas/authSchema';
import { authService } from '@/services/authService';
import { useAppStore } from '@/store/useAppStore';
import { storage } from '@/utils/storage';

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const { preferences, updatePreference, bumpMetrics } = useAppStore();
  const [savingPwd, setSavingPwd] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
  });

  const onChangePassword = async (values) => {
    setSavingPwd(true);
    try {
      const res = await authService.changePasswordDemo(values);
      showToast({ title: 'Password Validated', description: res.message, type: 'success' });
      reset();
    } catch (err) {
      showToast({ title: 'Validation Error', description: err.message, type: 'error' });
    } finally {
      setSavingPwd(false);
    }
  };

  const handleResetDemoData = () => {
    const currentSession = storage.get('auth_session', null);
    storage.clearAll();
    if (currentSession) storage.set('auth_session', currentSession);
    bumpMetrics();
    setConfirmResetOpen(false);
    showToast({
      title: 'Demo Data Reset',
      description: 'All local assessments, submissions, and reports restored to defaults.',
      type: 'info',
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Appearance */}
      <Card>
        <CardHeader title="Theme & Appearance" subtitle="Choose your preferred workspace color theme." />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              theme === 'light'
                ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/30 ring-2 ring-brand-500/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <Sun className="h-5 w-5 text-amber-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Light Theme</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Clean neutral grey & white SaaS surface</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              theme === 'dark'
                ? 'border-brand-500 bg-brand-950/40 ring-2 ring-brand-500/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <Moon className="h-5 w-5 text-brand-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Dark Theme</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Low-glare slate surface for long coding sessions</p>
            </div>
          </button>
        </div>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <CardHeader
          title="Notification Preferences"
          subtitle="Control simulated reminders and readiness digests."
          action={<Bell className="h-4 w-4 text-slate-400" />}
        />
        <div className="space-y-3">
          {[
            { key: 'emailReminders', label: 'Daily Practice Reminders', desc: 'Simulated reminders for pending recommendations' },
            { key: 'weeklyReportDigest', label: 'Weekly Readiness Digest', desc: 'Summary of aptitude, coding, and mock interview scores' },
            { key: 'streakAlerts', label: 'Consistency & Streak Alerts', desc: 'Notify when weekly goals are near completion' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(preferences[item.key])}
                onChange={(e) => {
                  updatePreference(item.key, e.target.checked);
                  showToast({ title: 'Preference Saved', type: 'success', duration: 2000 });
                }}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
            </label>
          ))}
        </div>
      </Card>

      {/* Password Change Demo */}
      <Card>
        <CardHeader
          title="Password Security (Demo)"
          subtitle="Demonstrates client-side schema validation against your current demo account."
          action={<Lock className="h-4 w-4 text-slate-400" />}
        />
        <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4 max-w-md">
          <Input
            label="Current Password"
            type="password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
          <Input
            label="New Password"
            type="password"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <Input
            label="Confirm New Password"
            type="password"
            error={errors.confirmNewPassword?.message}
            {...register('confirmNewPassword')}
          />
          <Button type="submit" variant="primary" loading={savingPwd}>
            Validate Password Update
          </Button>
        </form>
      </Card>

      {/* Local Demo Reset */}
      <Card className="border-amber-200 dark:border-amber-900/60">
        <CardHeader
          title="Reset Local Demo Data"
          subtitle="Clear locally stored attempts and restore default SkillNex sample data."
        />
        <Button
          variant="outline"
          leftIcon={<RotateCcw className="h-4 w-4" />}
          onClick={() => setConfirmResetOpen(true)}
        >
          Restore Default Demo State
        </Button>
      </Card>

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={handleResetDemoData}
        title="Restore Default Demo Data?"
        description="This will reset all local aptitude attempts, coding/SQL submissions, resume reports, and mock interviews back to initial demo values while keeping you signed in."
        confirmLabel="Reset Data"
        variant="danger"
      />
    </div>
  );
}
