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
      <div>
        <div
          className="mb-6 grid h-[46px] w-[46px] place-items-center rounded-[15px] bg-[#e9eee2] text-[#687e4c]"
          aria-hidden="true"
        >
          ✓
        </div>
        <h1
          className="m-0 font-display text-[clamp(36px,4vw,47px)] font-bold leading-[1.15] tracking-[-2.6px]"
          id="welcome-heading"
        >
          Account created.
        </h1>
        <p className="mb-[27px] mt-[15px] text-[15px] leading-[1.7] text-[#7b8179]">
          Your account is ready. Sign in to start compressing images.
        </p>
        <p className="mt-[25px] text-center text-[11px] text-[#8d9289]">
          <Link className="font-semibold text-[#66794e] no-underline hover:underline" to="/">Return to sign in</Link>
        </p>
      </div>
    );
  }

  return (
    <>
      <h1
        className="m-0 font-display text-[clamp(36px,4vw,47px)] font-bold leading-[1.15] tracking-[-2.6px]"
        id="welcome-heading"
      >
        Create your account.
      </h1>
      <p className="mb-[33px] mt-[15px] text-[15px] leading-[1.7] text-[#7b8179]">
        Sign up to start compressing your images.
      </p>

      <form className="mt-8 flex flex-col" noValidate onSubmit={handleSubmit}>
        <label className="mb-[9px] text-[12px] font-semibold text-[#3c433d]" htmlFor="email">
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

        <label className="mb-[9px] text-[12px] font-semibold text-[#3c433d]" htmlFor="password">
          Password
        </label>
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
            autoComplete="new-password"
            id="password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Choose a password"
            required
            className="h-full w-full border-0 bg-transparent text-[13px] text-[#303630] outline-none placeholder:text-[#b1b5ae]"
            type="password"
            value={password}
          />
        </div>

        <label className="mb-[9px] text-[12px] font-semibold text-[#3c433d]" htmlFor="confirm-password">
          Confirm password
        </label>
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
            autoComplete="new-password"
            id="confirm-password"
            name="confirmPassword"
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Re-enter your password"
            required
            className="h-full w-full border-0 bg-transparent text-[13px] text-[#303630] outline-none placeholder:text-[#b1b5ae]"
            type="password"
            value={confirmPassword}
          />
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
              Creating account…
            </>
          ) : (
            <>
              Create account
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
        Already have an account? <Link className="font-semibold text-[#66794e] no-underline hover:underline" to="/">Sign in</Link>
      </p>
    </>
  );
}

export default RegistrationPage;
