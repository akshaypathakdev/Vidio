import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../../../app/layouts/components/navbar/Navbar.jsx";
import { useVerifyEmailChange } from "../hooks/useAuthActions.js";

const VerifyEmailChange = () => {
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");

  const { status, message } = useVerifyEmailChange(token);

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

                <h1 className="mt-5 text-2xl font-bold">
                  Confirming New Email
                </h1>

                <p className="mt-2 text-sm leading-6 text-gray-400">
                  Please wait while we confirm your new email address.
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

                <h1 className="mt-5 text-2xl font-bold">
                  Email Changed Successfully
                </h1>

                <p className="mt-2 text-sm leading-6 text-gray-400">
                  {message}
                </p>

                <p className="mt-3 text-sm leading-6 text-gray-500">
                  Your session has been signed out for security. Please log in
                  again using your new email address.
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
                  {message || "Invalid or expired email verification link."}
                </p>

                <Link
                  to="/account/change-email"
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
                  Back to Change Email
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default VerifyEmailChange;
