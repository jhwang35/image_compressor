import { useState, type FormEvent } from 'react';

interface LoginResponse {
  token: string;
  tokenType: string;
  expiresAt: string;
}

function getErrorMessage(body: string): string {
  if (!body) {
    return 'We couldn’t sign you in. Check your details and try again.';
  }

  try {
    const error = JSON.parse(body) as { message?: string; error?: string };
    return (
      error.message ??
      error.error ??
      'We couldn’t sign you in. Check your details and try again.'
    );
  } catch {
    return 'We couldn’t sign you in. Check your details and try again.';
  }
}

function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [signedInEmail, setSignedInEmail] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email.trim(), password }),
      });

      if (!response.ok) {
        setErrorMessage(getErrorMessage(await response.text()));
        return;
      }

      const result = (await response.json()) as LoginResponse;
      if (!result.token || !result.tokenType) {
        throw new Error('The server returned an invalid sign-in response.');
      }

      localStorage.setItem(
        'image-compressor-token',
        `${result.tokenType} ${result.token}`,
      );
      setSignedInEmail(email.trim());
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

  function signOut() {
    localStorage.removeItem('image-compressor-token');
    setSignedInEmail('');
    setPassword('');
  }

  return (
    <main className="page-shell">
      <section className="login-panel" aria-labelledby="welcome-heading">
        <a className="brand" href="/" aria-label="Image Compressor home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path
                d="M5 10.5A3.5 3.5 0 0 1 8.5 7H13l2 2h8.5a3.5 3.5 0 0 1 3.5 3.5v10a3.5 3.5 0 0 1-3.5 3.5h-15A3.5 3.5 0 0 1 5 22.5v-12Z"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="m9.5 20 4.1-4.1a1.8 1.8 0 0 1 2.5 0l1 1 1.1-1.1a1.8 1.8 0 0 1 2.5 0l2.8 2.8M18 11.5h.01"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
          </span>
          <span className="brand-name">little<span>jpg</span></span>
        </a>

        <div className="form-content">
          {signedInEmail ? (
            <div className="success-state" role="status">
              <span className="success-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="m6 12 4 4 8-8"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </span>
              <p className="eyebrow">YOU’RE IN</p>
              <h1 id="welcome-heading">Welcome back.</h1>
              <p className="form-description">
                Signed in as <strong>{signedInEmail}</strong>. Your workspace is
                ready.
              </p>
              <button className="text-button" onClick={signOut} type="button">
                Sign in with another account
              </button>
            </div>
          ) : (
            <>
              <p className="eyebrow">YOUR IMAGE WORKSPACE</p>
              <h1 id="welcome-heading">Good images.<br />Smaller files.</h1>
              <p className="form-description">
                Sign in to pick up where you left off.
              </p>

              <form className="login-form" onSubmit={handleSubmit}>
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
                Need an account? <span>Ask your workspace admin.</span>
              </p>
            </>
          )}
        </div>

        <footer className="panel-footer">
          <span>© 2026 littlejpg</span>
          <span className="footer-dot" aria-hidden="true">·</span>
          <span>Made for lighter moments</span>
        </footer>
      </section>

      <aside className="visual-panel" aria-label="Image compression preview">
        <div className="visual-topline">
          <span className="online-indicator" />
          <span>LESS WEIGHT. MORE ROOM.</span>
        </div>

        <div className="visual-center">
          <div className="photo-card">
            <div className="photo-scene">
              <div className="sun" />
              <div className="mountain mountain-back" />
              <div className="mountain mountain-front" />
              <div className="water" />
              <div className="water-shimmer shimmer-one" />
              <div className="water-shimmer shimmer-two" />
              <div className="water-shimmer shimmer-three" />
            </div>
            <div className="photo-caption">
              <span>coastline_04.jpg</span>
              <span>ORIGINAL</span>
            </div>
          </div>

          <div className="compression-mark" aria-hidden="true">
            <span />
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12h14m-5-5 5 5-5 5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          </div>

          <div className="result-card">
            <div className="result-preview">
              <div className="mini-mountain mini-back" />
              <div className="mini-mountain mini-front" />
              <span className="result-sparkle">✳</span>
            </div>
            <div className="result-details">
              <div>
                <span className="result-label">COMPRESSED</span>
                <strong>Just as lovely.</strong>
              </div>
              <span className="size-badge">−82%</span>
            </div>
          </div>

          <div className="floating-badge">
            <span className="badge-check" aria-hidden="true">✓</span>
            <span><strong>2.4 MB</strong><small>saved in a snap</small></span>
          </div>
        </div>

        <div className="visual-bottom">
          <p>Every pixel, in its<br />happy place.</p>
          <div className="visual-bottom-meta">
            <span>01 — 02</span>
            <span className="progress-track"><span /></span>
          </div>
        </div>
        <div className="decorative-star star-one" aria-hidden="true">✳</div>
        <div className="decorative-star star-two" aria-hidden="true">✳</div>
      </aside>
    </main>
  );
}

export default App;
