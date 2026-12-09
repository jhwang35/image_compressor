import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signIn, signOut } from '../auth';
import ImageUploadPage from './ImageUploadPage';

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [signedInEmail, setSignedInEmail] = useState('');
  const [authToken, setAuthToken] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const session = await signIn(email, password);
      setAuthToken(session.token);
      setSignedInEmail(session.email);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to connect. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSignOut() {
    signOut();
    setAuthToken('');
    setSignedInEmail('');
    setPassword('');
    navigate('/');
  }

  if (signedInEmail) {
    return (
      <ImageUploadPage
        email={signedInEmail}
        onSignOut={handleSignOut}
        token={authToken}
      />
    );
  }

  return (
    <>
      <h1 id="welcome-heading">Login to begin.<br /></h1>

      <form className="login-form" noValidate onSubmit={handleSubmit}>
        <label htmlFor="email">Email address</label>
        <div className="input-wrap">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <rect
              x="2.5"
              y="4"
              width="15"
              height="12"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="m3.5 5.5 6.5 5 6.5-5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </svg>
          <input
            autoComplete="email"
            id="email"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
            type="email"
            value={email}
          />
        </div>

        <div className="label-row">
          <label htmlFor="password">Password</label>
        </div>
        <div className="input-wrap">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <rect
              x="3.5"
              y="8.5"
              width="13"
              height="9"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M6.5 8.5V6a3.5 3.5 0 1 1 7 0v2.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.5"
            />
          </svg>
          <input
            autoComplete="current-password"
            id="password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
            type={showPassword ? 'text' : 'password'}
            value={password}
          />
          <button
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="visibility-button"
            onClick={() => setShowPassword((visible) => !visible)}
            type="button"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>

        {errorMessage && (
          <p className="error-message" role="alert">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle
                cx="10"
                cy="10"
                r="7.5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M10 6.5v4M10 13.5h.01"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </svg>
            {errorMessage}
          </p>
        )}

        <button
          className="submit-button"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M4 10h12m-5-5 5 5-5 5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.7"
                />
              </svg>
            </>
          )}
        </button>
      </form>

      <p className="signup-note">
        Need an account? <Link to="/register">Create one</Link>
      </p>
    </>
  );
}

export default LoginPage;
