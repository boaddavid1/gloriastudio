import { z } from 'zod';
import { UserRole } from '../types/roles';

export const RegisterRequestSchema = z.object({
  fullName: z.string().min(2, 'Full name must contain at least 2 characters').max(150),
  email: z.string().email('Please enter a valid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must not exceed 100 characters'),
  // Public registration only permits STUDENT role; attempts to register as ADMIN or INSTRUCTOR are strictly rejected.
  role: z.enum([UserRole.STUDENT]).optional().default(UserRole.STUDENT),
});

export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const GoogleCredentialRequestSchema = z.object({
  credential: z.string().min(10, 'Google credential token is required'),
});

export type GoogleCredentialRequest = z.infer<typeof GoogleCredentialRequestSchema>;


