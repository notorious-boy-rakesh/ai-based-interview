import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Save, User } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { profileSchema } from '@/schemas/authSchema';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      collegeName: user?.collegeName || '',
      department: user?.department || '',
      graduationYear: user?.graduationYear || '2026',
      targetRole: user?.targetRole || 'Software Development Engineer (SDE-1)',
      skills: (user?.skills || []).join(', '),
      careerInterests: (user?.careerInterests || []).join(', '),
    },
  });

  const completionFields = [
    user?.fullName,
    user?.collegeName,
    user?.department,
    user?.graduationYear,
    user?.targetRole,
    user?.skills?.length > 0,
    user?.careerInterests?.length > 0,
  ].filter(Boolean).length;
  const completionPct = Math.round((completionFields / 7) * 100);

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      await updateProfile(values);
      showToast({
        title: 'Profile Updated',
        description: 'Your student profile changes are saved locally.',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Update Failed',
        description: err.message || 'Unable to save profile.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-brand-600 text-white flex items-center justify-center">
              <User className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{user?.fullName}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
            </div>
          </div>
          <div className="sm:text-right">
            <Badge tone={completionPct === 100 ? 'success' : 'brand'}>
              <CheckCircle2 className="h-3.5 w-3.5" /> Profile {completionPct}% Complete
            </Badge>
            <div className="mt-2 h-2 w-44 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-brand-600 transition-all" style={{ width: `${completionPct}%` }} />
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Academic & Career Details"
          subtitle="Keep your profile updated so SkillNex recommendations stay aligned with your target role."
        />
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Full Name" error={errors.fullName?.message} {...register('fullName')} />
            <Input label="Email Address" value={user?.email || ''} disabled helperText="Email cannot be changed in demo mode." />
          </div>

          <Input label="College / University" error={errors.collegeName?.message} {...register('collegeName')} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Department" error={errors.department?.message} {...register('department')} />
            <Input label="Graduation Year" error={errors.graduationYear?.message} {...register('graduationYear')} />
            <Input label="Target Role" error={errors.targetRole?.message} {...register('targetRole')} />
          </div>

          <Input
            label="Technical Skills (comma-separated)"
            placeholder="JavaScript, React, Python, SQL, DSA"
            error={errors.skills?.message}
            {...register('skills')}
          />

          <Input
            label="Career Interests (comma-separated)"
            placeholder="Full-Stack Engineering, Backend Systems"
            error={errors.careerInterests?.message}
            {...register('careerInterests')}
          />

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="primary" leftIcon={<Save className="h-4 w-4" />} loading={saving}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
