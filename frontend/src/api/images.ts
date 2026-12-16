import { z } from 'zod';
import { authorizationHeaders } from '../lib/auth';
import { routes } from './routes';

export interface ProcessedImageResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  percentSaved: number;
  originalRetained: boolean;
}

const savedImageSchema = z.object({
  id: z.string().min(1),
  fileName: z.string().min(1),
  compressedSize: z.number().int().nonnegative(),
  quality: z.number().int().min(0).max(100),
  createdAt: z.string().min(1),
});

const savedImagesSchema = z.array(savedImageSchema);

export type SavedImageMetadata = z.infer<typeof savedImageSchema>;

function getResponseNumber(response: Response, headerName: string): number {
  const header = response.headers.get(headerName);
  const value = Number(header);

  if (header === null || !Number.isFinite(value)) {
    throw new Error('The server returned invalid compression results.');
  }

  return value;
}

export async function processImage(
  file: File,
  quality: number,
  token: string,
): Promise<ProcessedImageResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('quality', String(quality));

  const response = await fetch(routes.processImage.url, {
    method: routes.processImage.method,
    headers: authorizationHeaders(token),
    body: formData,
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || 'Unable to process this image. Please try again.');
  }

  const blob = await response.blob();
  if (blob.size === 0) {
    throw new Error('The server returned an empty image.');
  }

  const originalSize = getResponseNumber(response, 'X-Original-Size');
  const compressedSize = getResponseNumber(response, 'X-Compressed-Size');
  const percentSaved = getResponseNumber(response, 'X-Percent-Saved');
  const originalRetained = response.headers.get('X-Original-Retained') === 'true';
  if (compressedSize !== blob.size) {
    throw new Error('The server returned inconsistent compression results.');
  }

  return { blob, originalSize, compressedSize, percentSaved, originalRetained };
}

// get metadata for image to display on gallery card 
export async function fetchSavedImages(
  token: string,
): Promise<SavedImageMetadata[]> {
  const response = await fetch(routes.fetchSavedImages.url, {
    method: routes.fetchSavedImages.method,
    headers: authorizationHeaders(token),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || 'Unable to load your saved images. Please try again.');
  }

  const result = savedImagesSchema.safeParse(await response.json());
  if (!result.success) {
    throw new Error('The server returned an invalid saved-image list.');
  }

  return result.data;
}

export async function fetchSavedImageContent(
  imageId: string,
  token: string,
): Promise<Blob> {
  const response = await fetch(routes.fetchSavedImageContent.url(imageId), {
    method: routes.fetchSavedImageContent.method,
    headers: authorizationHeaders(token),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || 'Unable to load this saved image. Please try again.');
  }

  const blob = await response.blob();
  if (blob.size === 0) {
    throw new Error('The server returned an empty image.');
  }

  return blob;
}

export async function deleteSavedImage(
  imageId: string,
  token: string,
): Promise<void> {
  const response = await fetch(routes.deleteSavedImage.url(imageId), {
    method: routes.deleteSavedImage.method,
    headers: authorizationHeaders(token),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || 'Unable to delete this saved image. Please try again.');
  }
}

export async function saveImage(
  blob: Blob,
  fileName: string,
  originalSize: number,
  quality: number,
  token: string,
): Promise<void> {
  const formData = new FormData();
  formData.append('file', blob, fileName);
  formData.append('originalSize', String(originalSize));
  formData.append('quality', String(quality));

  const response = await fetch(routes.saveImage.url, {
    method: routes.saveImage.method,
    headers: authorizationHeaders(token),
    body: formData,
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || 'Unable to save this image. Please try again.');
  }
}
