import { cleanup, render, screen } from '@testing-library/react';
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
      blob: async () => new Blob(['compressed-image'], { type: 'image/jpeg' }),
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

    await user.click(screen.getByRole('button', { name: 'Compress image' }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Choose an image file.',
    );
  });
});
