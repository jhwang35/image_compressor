import { z } from 'zod';

export const loginRequestSchema = z.object({
  username: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const imageProcessingRequestSchema = z.object({
  file: z.instanceof(File).refine((file) => file.size > 0, 'Choose an image file.'),
  quality: z.number().int().min(0).max(100),
});

export type ImageProcessingRequest = z.infer<
  typeof imageProcessingRequestSchema
>;
