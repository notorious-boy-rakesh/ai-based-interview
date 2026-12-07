import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(80, 'Full name is too long'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[0-9]/, 'Password must include at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    collegeName: z.string().trim().min(2, 'College name is required'),
    department: z.string().trim().min(2, 'Department is required'),
    graduationYear: z
      .string()
      .regex(/^(202[0-9]|203[0-5])$/, 'Enter a valid graduation year (2020–2035)'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(80),
  collegeName: z.string().trim().min(2, 'College name is required'),
  department: z.string().trim().min(2, 'Department is required'),
  graduationYear: z.string().regex(/^(202[0-9]|203[0-5])$/, 'Enter a valid graduation year'),
  skills: z.string().trim().min(2, 'Add at least one technical skill'),
  careerInterests: z.string().trim().min(2, 'Add at least one career interest'),
  targetRole: z.string().trim().min(2, 'Target role is required'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number')
      .regex(/[^A-Za-z0-9]/, 'Include at least one special character'),
    confirmNewPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'New passwords do not match',
    path: ['confirmNewPassword'],
  });
