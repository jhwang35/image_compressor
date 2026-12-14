import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { registerAccount } from '../lib/auth';

function RegistrationPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await registerAccount(email, password, confirmPassword);
      setIsRegistered(true);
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

  if (isRegistered) {
    return (
      <div className="success-state">
        <div className="success-icon" aria-hidden="true">✓</div>
        <h1 id="welcome-heading">Account created.</h1>
        <p className="form-description">
          Your account is ready. Sign in to start compressing images.
        </p>
        <p className="signup-note">
          <Link to="/">Return to sign in</Link>
        </p>
      </div>
    );
  }

  return (
    <>
      <h1 id="welcome-heading">Create your account.</h1>
      <p className="form-description">
        Sign up to start compressing your images.
      </p>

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

        <label htmlFor="password">Password</label>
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
            autoComplete="new-password"
            id="password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Choose a password"
            required
            type="password"
            value={password}
          />
        </div>

        <label htmlFor="confirm-password">Confirm password</label>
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
            autoComplete="new-password"
            id="confirm-password"
            name="confirmPassword"
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Re-enter your password"
            required
            type="password"
            value={confirmPassword}
          />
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
              Creating account…
            </>
          ) : (
            <>
              Create account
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
        Already have an account? <Link to="/">Sign in</Link>
      </p>
    </>
  );
}

export default RegistrationPage;
