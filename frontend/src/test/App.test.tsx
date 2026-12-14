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

    await user.click(screen.getByRole('link', { name: 'Sign in' }));
    expect(
      await screen.findByRole('heading', { name: 'Login to begin.' }),
    ).toBeInTheDocument();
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
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          token: 'test-token',
          tokenType: 'Bearer',
          expiresAt: '2026-12-03T00:00:00Z',
        }),
      }),
    );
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
    expect(
      screen.getByRole('heading', { name: 'Saved images' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'cat.jpg' })).toHaveAttribute(
      'src',
      '/placeholder/cat.jpg',
    );

    await user.click(screen.getByRole('button', { name: 'Delete cat.jpg' }));
    expect(screen.queryByRole('img', { name: 'cat.jpg' })).not.toBeInTheDocument();
    expect(screen.getByText('3 IMAGES SAVED')).toBeInTheDocument();
    expect(localStorage.getItem('image-compressor-token')).toBe(
      'Bearer test-token',
    );
    expect(localStorage.getItem('image-compressor-email')).toBe(
      'person@example.com',
    );

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(
      await screen.findByRole('heading', { name: 'Login to begin.' }),
    ).toBeInTheDocument();
    expect(localStorage.getItem('image-compressor-token')).toBeNull();
    expect(localStorage.getItem('image-compressor-email')).toBeNull();
  });
});
