import { z } from 'zod';

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

export const SUPPORTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/bmp',
  'image/tiff',
] as const;

export const loginRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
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
  file: z.instanceof(File).refine((file) => file.size > 0, 'Choose an image file.')
  .refine(
      (file) => file.size <= MAX_FILE_SIZE_BYTES,
      'Image must be 15 MiB or smaller.',
    )
    .refine(
      (file) => SUPPORTED_IMAGE_MIME_TYPES.some((type) => type === file.type),
      'Supported image types are JPEG, PNG, GIF, BMP, and TIFF.',
    ),
  quality: z.number().int().min(0).max(100),
  
});

export type ImageProcessingRequest = z.infer<
  typeof imageProcessingRequestSchema
>;
