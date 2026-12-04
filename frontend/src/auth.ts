import { z } from 'zod';
import { loginRequestSchema } from './definitions';
import { routes } from './routes';

const TOKEN_STORAGE_KEY = 'image-compressor-token';
const signInFallbackMessage =
  'We couldn’t sign you in. Check your details and try again.';

const loginResponseSchema = z.object({
  token: z.string().min(1),
  tokenType: z.string().min(1),
  expiresAt: z.string(),
});

export interface AuthSession {
  email: string;
  token: string;
}

function getErrorMessage(body: string): string {
  if (!body) {
    return signInFallbackMessage;
  }

  try {
    const error = JSON.parse(body) as { message?: string; error?: string };
    return error.message ?? error.error ?? signInFallbackMessage;
  } catch {
    return signInFallbackMessage;
  }
}

export function authorizationHeaders(token: string): HeadersInit {
  return { Authorization: token };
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
    throw new Error(getErrorMessage(await response.text()));
  }

  const result = loginResponseSchema.safeParse(await response.json());
  if (!result.success) {
    throw new Error('The server returned an invalid sign-in response.');
  }

  const token = `${result.data.tokenType} ${result.data.token}`;
  localStorage.setItem(TOKEN_STORAGE_KEY, token);

  return { email: request.data.username, token };
}

export function signOut(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}
