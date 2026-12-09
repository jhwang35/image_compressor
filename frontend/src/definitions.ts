import { z } from 'zod';

export const loginRequestSchema = z.object({
  username: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const registrationRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  confirmPassword: z.string().min(6, 'Password must be at least 6 characters.'),
}).refine((data) => data.password === data.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.',
});

export type RegistrationRequest = z.infer<typeof registrationRequestSchema>;

export const imageProcessingRequestSchema = z.object({
  file: z.instanceof(File).refine((file) => file.size > 0, 'Choose an image file.'),
  quality: z.number().int().min(0).max(100),
});

export type ImageProcessingRequest = z.infer<
  typeof imageProcessingRequestSchema
>;
