import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('app routes', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('navigates between sign-in and registration without reloading', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('link', { name: 'Create one' }));
    expect(
      await screen.findByRole('heading', { name: 'Create your account.' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Create account — Image Compressor');

    await user.click(screen.getByRole('link', { name: 'Sign in' }));
    expect(
      await screen.findByRole('heading', { name: 'Login to begin.' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Sign in — Image Compressor');
  });

  it('redirects signed-out visitors from uploads to sign-in', async () => {
    window.history.replaceState({}, '', '/upload');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Login to begin.' }),
    ).toBeInTheDocument();
  });

  it('navigates to uploads after sign-in and clears the session on sign-out', async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn().mockReturnValue('blob:photo-preview');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, {
        createObjectURL,
        revokeObjectURL,
      }),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          token: 'test-token',
          tokenType: 'Bearer',
          expiresAt: '2026-12-03T00:00:00Z',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            id: 'image-1',
            fileName: 'photo.jpg',
            compressedSize: 1024,
            quality: 80,
            createdAt: '2026-12-01T10:00:00Z',
          },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        blob: async () => new Blob(['compressed-image'], { type: 'image/jpeg' }),
      })
      .mockResolvedValueOnce({
        ok: true,
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);

    await user.type(screen.getByLabelText('Email address'), 'person@example.com');
    await user.type(
      screen.getByLabelText('Password', { selector: 'input' }),
      'correct-horse',
    );
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByRole('heading', { name: 'Upload an image' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Compress images — Image Compressor');
    expect(
      screen.getByRole('heading', { name: 'Saved images' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('img', {
        name: 'photo.jpg',
      }),
    ).toHaveAttribute('src', 'blob:photo-preview');
    expect(
      screen.getByRole('link', { name: 'Download photo.jpg' }),
    ).toHaveAttribute('href', 'blob:photo-preview');
    expect(screen.getByText('photo.jpg')).toBeInTheDocument();
    expect(screen.getByText('Size: 1.0 KB')).toBeInTheDocument();
    expect(screen.queryByText(/^(Original|Quality):/)).not.toBeInTheDocument();
    expect(screen.getByText('1 IMAGE SAVED')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/images', {
      method: 'GET',
      headers: { Authorization: 'Bearer test-token' },
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/images/image-1/content',
      {
        method: 'GET',
        headers: { Authorization: 'Bearer test-token' },
      },
    );
    expect(localStorage.getItem('image-compressor-token')).toBe(
      'Bearer test-token',
    );
    expect(localStorage.getItem('image-compressor-email')).toBe(
      'person@example.com',
    );

    await user.click(screen.getByRole('button', { name: 'Delete photo.jpg' }));
    expect(await screen.findByText('Your gallery is empty')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:photo-preview');
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/images/image-1',
      {
        method: 'DELETE',
        headers: { Authorization: 'Bearer test-token' },
      },
    );

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(
      await screen.findByRole('heading', { name: 'Login to begin.' }),
    ).toBeInTheDocument();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:photo-preview');
    expect(localStorage.getItem('image-compressor-token')).toBeNull();
    expect(localStorage.getItem('image-compressor-email')).toBeNull();
  });

  it('shows an error when the saved gallery cannot be fetched', async () => {
    localStorage.setItem('image-compressor-token', 'Bearer test-token');
    localStorage.setItem('image-compressor-email', 'person@example.com');
    window.history.replaceState({}, '', '/upload');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        text: async () => 'Gallery unavailable.',
      }),
    );

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Gallery unavailable.',
    );
  });
});
