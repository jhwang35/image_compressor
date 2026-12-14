import { z } from 'zod';
import {
  loginRequestSchema,
  registrationRequestSchema,
} from '../definitions';
import { routes } from '../api/routes';

const TOKEN_STORAGE_KEY = 'image-compressor-token';
const EMAIL_STORAGE_KEY = 'image-compressor-email';
const signInFallbackMessage =
  'We couldn’t sign you in. Check your details and try again.';
const registrationFallbackMessage =
  'We couldn’t create your account. Check your details and try again.';

const loginResponseSchema = z.object({
  token: z.string().min(1),
  tokenType: z.string().min(1),
  expiresAt: z.string(),
});

export interface AuthSession {
  email: string;
  token: string;
}

function getErrorMessage(body: string, fallbackMessage: string): string {
  if (!body) {
    return fallbackMessage;
  }

  try {
    const error = JSON.parse(body) as { message?: string; error?: string };
    return error.message ?? error.error ?? fallbackMessage;
  } catch {
    return fallbackMessage;
  }
}

export function authorizationHeaders(token: string): HeadersInit {
  return { Authorization: token };
}

export function getAuthSession(): AuthSession | null {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const email = localStorage.getItem(EMAIL_STORAGE_KEY);

  if (!token || !email) {
    return null;
  }

  return { email, token };
}

export async function registerAccount(
  email: string,
  password: string,
  confirmPassword: string,
): Promise<void> {
  const request = registrationRequestSchema.safeParse({
    email,
    password,
    confirmPassword,
  });

  if (!request.success) {
    throw new Error(
      request.error.issues[0]?.message ?? 'Check your details and try again.',
    );
  }

  const response = await fetch(routes.register.url, {
    method: routes.register.method,
    headers: routes.register.headers,
    body: JSON.stringify({
      email: request.data.email,
      password: request.data.password,
    }),
  });

  if (!response.ok) {
    throw new Error(
      getErrorMessage(await response.text(), registrationFallbackMessage),
    );
  }
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  const request = loginRequestSchema.safeParse({
    username: email,
    password,
  });

  if (!request.success) {
    throw new Error(
      request.error.issues[0]?.message ?? 'Check your details and try again.',
    );
  }

  const response = await fetch(routes.login.url, {
    method: routes.login.method,
    headers: routes.login.headers,
    body: JSON.stringify(request.data),
  });

  if (!response.ok) {
    throw new Error(getErrorMessage(await response.text(), signInFallbackMessage));
  }

  const result = loginResponseSchema.safeParse(await response.json());
  if (!result.success) {
    throw new Error('The server returned an invalid sign-in response.');
  }

  const token = `${result.data.tokenType} ${result.data.token}`;
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(EMAIL_STORAGE_KEY, request.data.username);

  return { email: request.data.username, token };
}

export function signOut(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(EMAIL_STORAGE_KEY);
}
