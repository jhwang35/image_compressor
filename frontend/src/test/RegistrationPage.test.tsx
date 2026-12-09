import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RegistrationPage from '../ui/RegistrationPage';

describe('registration page', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('creates an account with the entered email and password', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    render(
      <MemoryRouter>
        <RegistrationPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Email address'), 'person@example.com');
    await user.type(
      screen.getByLabelText('Password', { selector: 'input' }),
      'correct-horse',
    );
    await user.type(
      screen.getByLabelText('Confirm password'),
      'correct-horse',
    );
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'person@example.com',
          password: 'correct-horse',
        }),
      }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Account created.' }),
    ).toBeInTheDocument();
  });

  it('does not send invalid registration data to the backend', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
      <MemoryRouter>
        <RegistrationPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Email address'), 'not-an-email');
    await user.type(
      screen.getByLabelText('Password', { selector: 'input' }),
      'correct-horse',
    );
    await user.type(
      screen.getByLabelText('Confirm password'),
      'correct-horse',
    );
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a valid email address.',
    );
  });

  it('does not send registration data when passwords do not match', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
      <MemoryRouter>
        <RegistrationPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Email address'), 'person@example.com');
    await user.type(
      screen.getByLabelText('Password', { selector: 'input' }),
      'correct-horse',
    );
    await user.type(screen.getByLabelText('Confirm password'), 'different-horse');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Passwords do not match.',
    );
  });
});
