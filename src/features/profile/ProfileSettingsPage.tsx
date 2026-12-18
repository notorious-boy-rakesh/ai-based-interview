import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Moon, RotateCcw, Save, Sun } from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '@/app/providers/AuthContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal, StaggerGroup, StaggerItem } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { passwordChangeSchema, profileUpdateSchema } from '@/schemas/forms';
import { authService } from '@/services/authService';
import { storage } from '@/utils/storage';

type ProfileValues = z.infer<typeof profileUpdateSchema>;
type PwdValues = z.infer<typeof passwordChangeSchema>;

export function ProfileSettingsPage() {
  const { user, updateProfile, bumpMetrics } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [emailDigest, setEmailDigest] = useState(user?.preferences?.emailDigest ?? true);
  const [reducedEffects, setReducedEffects] = useState(user?.preferences?.reducedEffects ?? false);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      institution: user?.institution || '',
      department: user?.department || '',
      graduationYear: user?.graduationYear || '2026',
      targetRole: user?.targetRole || '',
      skillsText: (user?.skills || []).join(', '),
      dailyGoalMinutes: user?.preferences?.dailyGoalMinutes || 60,
      focusTrack: user?.preferences?.focusTrack || 'Full-Stack & Systems',
    },
  });

  const pwdForm = useForm<PwdValues>({
    resolver: zodResolver(passwordChangeSchema),
  });

  const onSaveProfile = async (values: ProfileValues) => {
    setSavingProfile(true);
    try {
      await updateProfile({
        fullName: values.fullName,
        institution: values.institution,
        department: values.department,
        graduationYear: values.graduationYear,
        targetRole: values.targetRole,
        skills: values.skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferences: {
          dailyGoalMinutes: values.dailyGoalMinutes,
          focusTrack: values.focusTrack,
          emailDigest,
          reducedEffects,
        },
      });
      showToast({
        title: 'Profile & Preferences Saved',
        description: 'Updated locally in browser storage.',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Save Failed',
        description: err instanceof Error ? err.message : 'Unable to save profile.',
        type: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const onPasswordSubmit = async (values: PwdValues) => {
    setSavingPwd(true);
    try {
      const res = await authService.validatePasswordChange(values.currentPassword);
      showToast({ title: 'Password Validated', description: res.message, type: 'success' });
      pwdForm.reset();
    } catch (err) {
      showToast({
        title: 'Validation Failed',
        description: err instanceof Error ? err.message : 'Invalid current password.',
        type: 'error',
      });
    } finally {
      setSavingPwd(false);
    }
  };

  const handleResetDemo = () => {
    const activeSession = storage.get('auth_session', null);
    storage.clearAll();
    if (activeSession) storage.set('auth_session', activeSession);
    bumpMetrics();
    setResetOpen(false);
    showToast({ title: 'Demonstration State Reset', type: 'info' });
  };

  return (
    <StaggerGroup className="max-w-4xl space-y-8">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Module 09 / Account"
          title="Profile & Preferences"
          subtitle="Manage candidate details, preparation targets, notifications, and local demonstration settings."
        />
        <Badge tone="acid">{user?.role.toUpperCase()} ACCOUNT</Badge>
      </EditorialReveal>

      <StaggerItem>
      <Panel>
        <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              error={profileForm.formState.errors.fullName?.message}
              {...profileForm.register('fullName')}
            />
            <Input
              label="Email Address"
              value={user?.email || ''}
              disabled
              helperText="Account email is fixed in demonstration mode."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Institution"
              error={profileForm.formState.errors.institution?.message}
              {...profileForm.register('institution')}
            />
            <Input
              label="Department"
              error={profileForm.formState.errors.department?.message}
              {...profileForm.register('department')}
            />
            <Input
              label="Graduation Year"
              error={profileForm.formState.errors.graduationYear?.message}
              {...profileForm.register('graduationYear')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Target Role"
              error={profileForm.formState.errors.targetRole?.message}
              {...profileForm.register('targetRole')}
            />
            <Input
              label="Focus Track"
              error={profileForm.formState.errors.focusTrack?.message}
              {...profileForm.register('focusTrack')}
            />
            <Input
              label="Daily Goal (Minutes)"
              type="number"
              error={profileForm.formState.errors.dailyGoalMinutes?.message}
              {...profileForm.register('dailyGoalMinutes')}
            />
          </div>

          <Input
            label="Technical Skills (Comma-Separated)"
            error={profileForm.formState.errors.skillsText?.message}
            {...profileForm.register('skillsText')}
          />

          <div className="pt-2 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-copper">Visual Theme</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`rounded border p-3.5 text-left flex items-center gap-3 transition-colors ${
                  theme === 'light'
                    ? 'border-acidtext bg-acid/30'
                    : 'border-bordergrey bg-carbon hover:border-moss'
                }`}
              >
                <Sun className="h-4 w-4 text-copper shrink-0" />
                <div>
                  <p className="text-sm font-medium text-chalk">Light Theme</p>
                  <p className="text-[11px] text-ash">Buttercream × Pistachio × Acid Lime</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`rounded border p-3.5 text-left flex items-center gap-3 transition-colors ${
                  theme === 'dark'
                    ? 'border-acidtext bg-acid/15'
                    : 'border-bordergrey bg-carbon hover:border-moss'
                }`}
              >
                <Moon className="h-4 w-4 text-acidtext shrink-0" />
                <div>
                  <p className="text-sm font-medium text-chalk">Dark Theme</p>
                  <p className="text-[11px] text-ash">Carbon × Acid × Copper</p>
                </div>
              </button>
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-copper">Preferences</p>
            <label className="flex items-center justify-between rounded border border-bordergrey bg-carbon p-3 text-sm cursor-pointer">
              <span className="text-chalk">Weekly Readiness Digest Notifications (Simulated)</span>
              <input
                type="checkbox"
                checked={emailDigest}
                onChange={(e) => setEmailDigest(e.target.checked)}
                className="rounded border-bordergrey bg-charcoal text-acidtext"
              />
            </label>
            <label className="flex items-center justify-between rounded border border-bordergrey bg-carbon p-3 text-sm cursor-pointer">
              <span className="text-chalk">Prefer Subtle UI Motion</span>
              <input
                type="checkbox"
                checked={reducedEffects}
                onChange={(e) => setReducedEffects(e.target.checked)}
                className="rounded border-bordergrey bg-charcoal text-acidtext"
              />
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="acid" leftIcon={<Save className="h-4 w-4" />} loading={savingProfile}>
              Save Changes
            </Button>
          </div>
        </form>
      </Panel>
      </StaggerItem>

      <StaggerItem>
      <Panel className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-chalk flex items-center gap-2">
          <Lock className="h-4 w-4 text-copper" /> Password Change Simulation
        </h2>
        <form onSubmit={pwdForm.handleSubmit(onPasswordSubmit)} className="space-y-4 max-w-md">
          <Input
            label="Current Password"
            type="password"
            error={pwdForm.formState.errors.currentPassword?.message}
            {...pwdForm.register('currentPassword')}
          />
          <Input
            label="New Password"
            type="password"
            error={pwdForm.formState.errors.newPassword?.message}
            {...pwdForm.register('newPassword')}
          />
          <Input
            label="Confirm New Password"
            type="password"
            error={pwdForm.formState.errors.confirmNewPassword?.message}
            {...pwdForm.register('confirmNewPassword')}
          />
          <Button type="submit" variant="outline" loading={savingPwd}>
            Validate Password Update
          </Button>
        </form>
      </Panel>
      </StaggerItem>

      <StaggerItem>
      <Panel className="flex flex-wrap items-center justify-between gap-4 border-copper/40">
        <div>
          <h3 className="font-display text-base font-semibold text-chalk">Restore Default Demo Data</h3>
          <p className="text-xs text-ash">Clear local assessments, submissions, and reports back to initial defaults.</p>
        </div>
        <Button variant="outline" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={() => setResetOpen(true)}>
          Reset Local Data
        </Button>
      </Panel>
      </StaggerItem>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleResetDemo}
        variant="danger"
        title="Reset Demonstration Data?"
        description="All locally recorded assessments, code/SQL submissions, and mock interview reports will revert to initial seed data."
        confirmLabel="Reset Data"
      />
    </StaggerGroup>
  );
}
