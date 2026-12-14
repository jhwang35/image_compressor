import { authorizationHeaders } from '../lib/auth';
import { routes } from './routes';

export interface ProcessedImageResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  percentSaved: number;
}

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
  if (compressedSize !== blob.size) {
    throw new Error('The server returned inconsistent compression results.');
  }

  return { blob, originalSize, compressedSize, percentSaved };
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
