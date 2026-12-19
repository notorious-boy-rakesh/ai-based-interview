export type AdminSubRole =
  | 'Super Admin'
  | 'Student Manager'
  | 'Assessment Admin'
  | 'Resume Reviewer'
  | 'Analytics Admin';

export type AdminPermission =
  | 'manage_students'
  | 'manage_batches'
  | 'manage_assessments'
  | 'manage_questions'
  | 'manage_coding_sql'
  | 'manage_interviews'
  | 'review_resumes'
  | 'manage_communication'
  | 'view_analytics_reports'
  | 'manage_admins_settings';

export const ADMIN_ROLE_PERMISSIONS: Record<AdminSubRole, AdminPermission[]> = {
  'Super Admin': [
    'manage_students',
    'manage_batches',
    'manage_assessments',
    'manage_questions',
    'manage_coding_sql',
    'manage_interviews',
    'review_resumes',
    'manage_communication',
    'view_analytics_reports',
    'manage_admins_settings',
  ],
  'Student Manager': [
    'manage_students',
    'manage_batches',
    'manage_communication',
    'view_analytics_reports',
  ],
  'Assessment Admin': [
    'manage_assessments',
    'manage_questions',
    'manage_coding_sql',
    'manage_interviews',
    'view_analytics_reports',
  ],
  'Resume Reviewer': [
    'review_resumes',
    'manage_communication',
    'view_analytics_reports',
  ],
  'Analytics Admin': [
    'view_analytics_reports',
  ],
};

export function hasAdminPermission(
  user: { role?: string; adminRole?: AdminSubRole; permissions?: AdminPermission[] } | null | undefined,
  permission: AdminPermission
): boolean {
  if (!user || user.role !== 'admin') return false;
  if (user.permissions && user.permissions.length > 0) {
    return user.permissions.includes(permission);
  }
  const subRole: AdminSubRole = user.adminRole || 'Super Admin';
  return ADMIN_ROLE_PERMISSIONS[subRole]?.includes(permission) ?? false;
}
