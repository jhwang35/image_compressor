import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ImageUploadPage from '../ui/ImageUploadPage';

describe('image upload page', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('uploads the selected image with authorization and provides a download', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({
        'X-Original-Size': '5',
        'X-Compressed-Size': '3',
        'X-Percent-Saved': '40',
      }),
      blob: async () => new Blob(['abc'], { type: 'image/jpeg' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:compressed-image'),
      revokeObjectURL: vi.fn(),
    });
    render(
      <ImageUploadPage
        email="person@example.com"
        onSignOut={vi.fn()}
        token="Bearer test-token"
      />,
    );

    await user.upload(
      screen.getByLabelText('Image'),
      new File(['image'], 'photo.png', { type: 'image/png' }),
    );
    expect(screen.getByText('photo.png · 5 B')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Compress image' }));

    const [, options] = fetchMock.mock.calls[0];
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/images/process',
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer test-token' },
      }),
    );
    expect((options.body as FormData).get('file')).toBeInstanceOf(File);
    expect((options.body as FormData).get('quality')).toBe('75');
    expect(
      await screen.findByRole('link', { name: 'Download' }),
    ).toHaveAttribute('download', 'photo-compressed.jpg');
    expect(screen.getByText(/Original: 5 B/)).toHaveTextContent(
      'Original: 5 B · Compressed: 3 B',
    );
    expect(screen.getByText('Saved 40.0%')).toBeInTheDocument();
  });

  it('explains when compression keeps the original image', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({
        'X-Original-Size': '5',
        'X-Compressed-Size': '5',
        'X-Percent-Saved': '0',
        'X-Original-Retained': 'true',
      }),
      blob: async () => new Blob(['image'], { type: 'image/png' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:original-image'),
      revokeObjectURL: vi.fn(),
    });
    render(
      <ImageUploadPage
        email="person@example.com"
        onSignOut={vi.fn()}
        token="Bearer test-token"
      />,
    );

    await user.upload(
      screen.getByLabelText('Image'),
      new File(['image'], 'photo.png', { type: 'image/png' }),
    );
    await user.click(screen.getByRole('button', { name: 'Compress image' }));

    expect(
      await screen.findByText('Already optimized, select a lower quality'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute(
      'download',
      'photo-original.png',
    );
  });

  it('saves the compressed bytes with the compression metadata', async () => {
    const user = userEvent.setup();
    const compressedBlob = new Blob(['compressed-bytes'], {
      type: 'image/jpeg',
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({
          'X-Original-Size': '5',
          'X-Compressed-Size': String(compressedBlob.size),
          'X-Percent-Saved': '40',
        }),
        blob: async () => compressedBlob,
      })
      .mockResolvedValueOnce({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:compressed-image'),
      revokeObjectURL: vi.fn(),
    });
    render(
      <ImageUploadPage
        email="person@example.com"
        onSignOut={vi.fn()}
        token="Bearer test-token"
      />,
    );

    await user.upload(
      screen.getByLabelText('Image'),
      new File(['image'], 'photo.png', { type: 'image/png' }),
    );
    await user.click(screen.getByRole('button', { name: 'Compress image' }));
    await user.click(
      await screen.findByRole('button', { name: 'Save to library' }),
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/images/save',
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer test-token' },
      }),
    );
    const saveOptions = fetchMock.mock.calls[1][1];
    const saveFormData = saveOptions.body as FormData;
    const savedFile = saveFormData.get('file') as File;
    expect(savedFile).toBeInstanceOf(File);
    expect(savedFile.name).toBe('photo-compressed.jpg');
    const savedFileContents = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(savedFile);
    });
    expect(savedFileContents).toBe('compressed-bytes');
    expect(saveFormData.get('originalSize')).toBe('5');
    expect(saveFormData.get('quality')).toBe('75');
    expect(
      await screen.findByRole('button', { name: 'Saved to library' }),
    ).toBeDisabled();
    expect(screen.getByText('Image saved to your library.')).toBeInTheDocument();
  });

  it('does not submit without an image', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
      <ImageUploadPage
        email="person@example.com"
        onSignOut={vi.fn()}
        token="Bearer test-token"
      />,
    );

    expect(screen.getByRole('button', { name: 'Save to library' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Compress image' }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Choose an image file.',
    );
  });

  it('rejects image types outside the supported list before submitting', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
      <ImageUploadPage
        email="person@example.com"
        onSignOut={vi.fn()}
        token="Bearer test-token"
      />,
    );

    const input = screen.getByLabelText('Image');
    expect(input).toHaveAttribute(
      'accept',
      'image/jpeg,image/png,image/gif,image/bmp,image/tiff',
    );
    fireEvent.change(input, {
      target: {
        files: [new File(['image'], 'photo.webp', { type: 'image/webp' })],
      },
    });
    await user.click(screen.getByRole('button', { name: 'Compress image' }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Supported image types are JPEG, PNG, GIF, BMP, and TIFF.',
    );
  });
});
