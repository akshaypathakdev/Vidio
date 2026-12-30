import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../../../app/layouts/components/navbar/Navbar.jsx";
import { useVerifyEmail } from "../hooks/useAuthActions.js";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const {
    status,
    message,
    email,
    setEmail,
    resending,
    handleResend,
  } = useVerifyEmail(token);

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-white">
      <Navbar />

      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div
            className="
              rounded-2xl
              border
              border-[var(--color-border)]
              bg-[var(--color-surface)]
              p-6
              sm:p-8
            "
          >
            {/* Verifying */}
            {status === "verifying" && (
              <div className="text-center">
                <div
                  className="
                    mx-auto
                    flex
                    h-14
                    w-14
                    items-center
                    justify-center
                    rounded-full
                    bg-red-600/10
                    text-2xl
                    text-red-500
                  "
                >
                  ↻
                </div>

                <h1 className="mt-5 text-2xl font-bold">Verifying Email</h1>

                <p className="mt-2 text-sm leading-6 text-gray-400">
                  Please wait while we verify your email address.
                </p>
              </div>
            )}

            {/* Success */}
            {status === "success" && (
              <div className="text-center">
                <div
                  className="
                    mx-auto
                    flex
                    h-14
                    w-14
                    items-center
                    justify-center
                    rounded-full
                    bg-green-500/10
                    text-2xl
                    text-green-500
                  "
                >
                  ✓
                </div>

                <h1 className="mt-5 text-2xl font-bold">Email Verified</h1>

                <p className="mt-2 text-sm leading-6 text-gray-400">
                  {message}
                </p>

                <Link
                  to="/login"
                  className="
                    mt-6
                    inline-flex
                    w-full
                    items-center
                    justify-center
                    rounded-full
                    bg-red-600
                    px-5
                    py-2.5
                    text-sm
                    font-semibold
                    text-white
                    transition
                    hover:bg-[var(--color-primary-hover)]
                  "
                >
                  Continue to Login
                </Link>
              </div>
            )}

            {/* Error */}
            {status === "error" && (
              <div className="text-center">
                <div
                  className="
                    mx-auto
                    flex
                    h-14
                    w-14
                    items-center
                    justify-center
                    rounded-full
                    bg-red-600/10
                    text-2xl
                    text-red-500
                  "
                >
                  !
                </div>

                <h1 className="mt-5 text-2xl font-bold">Verification Failed</h1>

                <p className="mt-2 text-sm leading-6 text-gray-400">
                  {message}
                </p>

                <Link
                  to="/verify-email"
                  className="
                    mt-6
                    inline-flex
                    w-full
                    items-center
                    justify-center
                    rounded-full
                    bg-red-600
                    px-5
                    py-2.5
                    text-sm
                    font-semibold
                    text-white
                    transition
                    hover:bg-[var(--color-primary-hover)]
                  "
                >
                  Try Again
                </Link>
              </div>
            )}

            {/* Waiting / Resend */}
            {status === "waiting" && (
              <>
                <div className="text-center">
                  <div
                    className="
                      mx-auto
                      flex
                      h-14
                      w-14
                      items-center
                      justify-center
                      rounded-full
                      bg-red-600/10
                      text-2xl
                      text-red-500
                    "
                  >
                    ✉
                  </div>

                  <h1 className="mt-5 text-2xl font-bold">Verify Your Email</h1>

                  <p className="mt-2 text-sm leading-6 text-gray-400">
                    Enter your email address and we'll send you a new
                    verification link.
                  </p>
                </div>

                <form onSubmit={handleResend} className="mt-6">
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-gray-200"
                  >
                    Email Address
                  </label>

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="
                      h-11
                      w-full
                      rounded-xl
                      border
                      border-[var(--color-border)]
                      bg-[var(--color-background)]
                      px-4
                      text-sm
                      text-white
                      outline-none
                      placeholder:text-gray-500
                      transition
                      focus:border-red-600
                    "
                  />

                  <button
                    type="submit"
                    disabled={resending || !email.trim()}
                    className="
                      mt-4
                      w-full
                      rounded-full
                      bg-red-600
                      px-5
                      py-2.5
                      text-sm
                      font-semibold
                      text-white
                      transition
                      hover:bg-[var(--color-primary-hover)]
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    {resending ? "Sending..." : "Resend Verification Email"}
                  </button>
                </form>

                {message && (
                  <p className="mt-4 text-center text-sm text-gray-400">
                    {message}
                  </p>
                )}

                <div className="mt-6 border-t border-[var(--color-border)] pt-5 text-center">
                  <p className="text-sm text-gray-500">Already verified?</p>

                  <Link
                    to="/login"
                    className="
                      mt-1
                      inline-block
                      text-sm
                      font-medium
                      text-red-500
                      transition
                      hover:text-red-400
                    "
                  >
                    Go to Login
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default VerifyEmail;
