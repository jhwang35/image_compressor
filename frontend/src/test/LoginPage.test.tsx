import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '../ui/LoginPage';

describe('login page', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('sends the entered email and password to the login endpoint', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      text: async () => JSON.stringify({ message: 'Invalid email or password' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Email address'), 'person@example.com');
    await user.type(
      screen.getByLabelText('Password', { selector: 'input' }),
      'correct-horse',
    );
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'person@example.com',
          password: 'correct-horse',
        }),
      }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password',
    );
  });

  it('does not send invalid login data to the backend', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Email address'), 'not-an-email');
    await user.type(
      screen.getByLabelText('Password', { selector: 'input' }),
      'correct-horse',
    );
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a valid email address.',
    );
  });

  it('stores the bearer token and shows the image workspace on success', async () => {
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
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Email address'), 'person@example.com');
    await user.type(
      screen.getByLabelText('Password', { selector: 'input' }),
      'correct-horse',
    );
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Welcome back.' }))
      .toBeInTheDocument();
    expect(localStorage.getItem('image-compressor-token')).toBe(
      'Bearer test-token',
    );
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );
    const passwordInput = screen.getByLabelText('Password', { selector: 'input' });

    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('clears the stored token when signing out', async () => {
    const user = userEvent.setup();
    localStorage.setItem('image-compressor-token', 'Bearer old-token');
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
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Email address'), 'person@example.com');
    await user.type(
      screen.getByLabelText('Password', { selector: 'input' }),
      'correct-horse',
    );
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByRole('heading', { name: 'Welcome back.' });
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(localStorage.getItem('image-compressor-token')).toBeNull();
    expect(screen.getByLabelText('Email address')).toHaveValue('person@example.com');
    expect(screen.getByLabelText('Password', { selector: 'input' })).toHaveValue('');
  });
});
