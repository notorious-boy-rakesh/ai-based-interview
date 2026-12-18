import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number')
      .regex(/[^A-Za-z0-9]/, 'Include at least one special character'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    acceptTerms: z.boolean().refine((v) => v === true, 'You must accept the academic demonstration terms'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(80),
  institution: z.string().trim().min(2, 'Institution is required'),
  department: z.string().trim().min(2, 'Department is required'),
  graduationYear: z.string().regex(/^(202[0-9]|203[0-5])$/, 'Enter a valid year (2020–2035)'),
  targetRole: z.string().trim().min(2, 'Target role is required'),
  skillsText: z.string().trim().min(2, 'Enter at least one technical skill'),
  dailyGoalMinutes: z.coerce.number().min(15).max(300),
  focusTrack: z.string().trim().min(2, 'Focus track is required'),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'Minimum 8 characters')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/[0-9]/, 'Include a number')
      .regex(/[^A-Za-z0-9]/, 'Include a special character'),
    confirmNewPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    message: 'Passwords do not match',
    path: ['confirmNewPassword'],
  });

export const interviewSetupSchema = z.object({
  type: z.enum(['Technical', 'HR', 'Resume-Based']),
  topic: z.string().min(1, 'Select a topic'),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  questionCount: z.coerce.number().min(2).max(6),
  durationMinutes: z.coerce.number().min(5).max(45),
});
