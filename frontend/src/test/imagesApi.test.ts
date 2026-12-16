import { afterEach, describe, expect, it, vi } from 'vitest';
import { deleteSavedImage, fetchSavedImageContent, processImage } from '../api/images';

describe('processImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports when the original image was retained', async () => {
    const originalImage = new Blob(['original-bytes'], { type: 'image/png' });
    const fetchMock = vi.fn().mockResolvedValue(
      {
        ok: true,
        headers: new Headers({
          'X-Original-Retained': 'true',
          'X-Original-Size': String(originalImage.size),
          'X-Compressed-Size': String(originalImage.size),
          'X-Percent-Saved': '0',
        }),
        blob: async () => originalImage,
      },
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await processImage(
      new File(['original-bytes'], 'tiny.png', { type: 'image/png' }),
      100,
      '******',
    );

    expect(result.originalRetained).toBe(true);
    expect(result.blob.type).toBe('image/png');
    expect(result.compressedSize).toBe(originalImage.size);
  });
});

describe('fetchSavedImageContent', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches image content with authorization and returns the image blob', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('image-bytes', {
        status: 200,
        headers: { 'Content-Type': 'image/jpeg' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchSavedImageContent('image/123', 'Bearer token');
    await expect(result.text()).resolves.toBe('image-bytes');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/images/image%2F123/content',
      {
        method: 'GET',
        headers: { Authorization: 'Bearer token' },
      },
    );
  });

  it('reports server errors', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('Image not found', { status: 404 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchSavedImageContent('missing', 'Bearer token')).rejects.toThrow(
      'Image not found',
    );
  });

  it('rejects an empty image response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(null, { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchSavedImageContent('empty', 'Bearer token')).rejects.toThrow(
      'The server returned an empty image.',
    );
  });
});

describe('deleteSavedImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('deletes an image with authorization', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await deleteSavedImage('image/123', 'Bearer token');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/images/image%2F123',
      {
        method: 'DELETE',
        headers: { Authorization: 'Bearer token' },
      },
    );
  });

  it('reports server errors', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      text: async () => 'Unable to delete image.',
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteSavedImage('image-1', 'Bearer token')).rejects.toThrow(
      'Unable to delete image.',
    );
  });
});
