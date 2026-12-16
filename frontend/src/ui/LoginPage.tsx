import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signIn } from '../lib/auth';

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await signIn(email, password);
      navigate('/upload', { replace: true });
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

  return (
    <>
      <h1
        className="m-0 font-display text-[clamp(36px,4vw,47px)] font-bold leading-[1.15] tracking-[-2.6px]"
        id="welcome-heading"
      >
        Login to begin.<br />
      </h1>

      <form className="mt-8 flex flex-col" noValidate onSubmit={handleSubmit}>
        <label
          className="mb-[9px] text-[12px] font-semibold text-[#3c433d]"
          htmlFor="email"
        >
          Email address
        </label>
        <div className="mb-[21px] flex h-[52px] items-center rounded-[9px] border border-[#e4e6df] bg-white px-[14px] transition-[border-color,box-shadow] duration-150 focus-within:border-[#83966d] focus-within:shadow-[0_0_0_3px_rgba(131,150,109,0.12)]">
          <svg className="mr-[11px] h-[18px] w-[18px] shrink-0 text-[#a0a69c]" viewBox="0 0 20 20" fill="none" aria-hidden="true">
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
            className="h-full w-full border-0 bg-transparent text-[13px] text-[#303630] outline-none placeholder:text-[#b1b5ae]"
            type="email"
            value={email}
          />
        </div>

        <div className="flex justify-between">
          <label
            className="mb-[9px] text-[12px] font-semibold text-[#3c433d]"
            htmlFor="password"
          >
            Password
          </label>
        </div>
        <div className="mb-[21px] flex h-[52px] items-center rounded-[9px] border border-[#e4e6df] bg-white px-[14px] transition-[border-color,box-shadow] duration-150 focus-within:border-[#83966d] focus-within:shadow-[0_0_0_3px_rgba(131,150,109,0.12)]">
          <svg className="mr-[11px] h-[18px] w-[18px] shrink-0 text-[#a0a69c]" viewBox="0 0 20 20" fill="none" aria-hidden="true">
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
            className="h-full w-full border-0 bg-transparent text-[13px] text-[#303630] outline-none placeholder:text-[#b1b5ae]"
            type={showPassword ? 'text' : 'password'}
            value={password}
          />
          <button
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="shrink-0 border-0 bg-transparent py-[5px] pl-2 pr-0 text-[11px] font-semibold text-[#758563] transition-transform duration-[120ms] active:scale-[0.97]"
            onClick={() => setShowPassword((visible) => !visible)}
            type="button"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>

        {errorMessage && (
          <p className="-mt-[5px] mb-[15px] flex items-start gap-2 text-[12px] leading-[1.5] text-[#aa4842]" role="alert">
            <svg className="h-[17px] w-[17px] shrink-0" viewBox="0 0 20 20" fill="none" aria-hidden="true">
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
          className="mt-[3px] flex h-[51px] items-center justify-center gap-[9px] rounded-[9px] border-0 bg-[#687e4c] text-sm font-semibold text-white shadow-[0_5px_12px_rgba(74,94,49,0.12)] transition-[background,transform] duration-150 hover:-translate-y-px hover:bg-[#586d3e] active:scale-[0.97] enabled:cursor-pointer disabled:cursor-wait disabled:opacity-75"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? (
            <>
              <span className="h-[15px] w-[15px] animate-spin rounded-full border-2 border-white/45 border-t-white" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <svg className="h-[17px] w-[17px]" viewBox="0 0 20 20" fill="none" aria-hidden="true">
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

      <p className="mt-[25px] text-center text-[11px] text-[#8d9289]">
        Need an account? <Link className="font-semibold text-[#66794e] no-underline hover:underline" to="/register">Create one</Link>
      </p>
    </>
  );
}

export default LoginPage;
