import { useEffect, useRef, useState } from "react";
import { User, Settings, LogOut, LogIn, UserPlus } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { logoutUser } from "../../../../features/settings/services/settings.service.js";
import LogoutConfirm from "../../../../features/auth/components/LogoutConfirm.jsx";

function ProfileButton({ user }) {
  const [open, setOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const profileRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logoutUser();
      setLogoutOpen(false);
      navigate("/login");
    } catch (error) {
      console.error(
        "Logout failed:",
        error.response?.data?.message || error.message,
      );
    }
  };

  return (
    <div ref={profileRef} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-900 transition"
        title="Profile"
        aria-label="Open profile menu"
        aria-expanded={open}
      >
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt={user.username}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-sm font-semibold text-white">
            {user?.username?.charAt(0).toUpperCase() || <User size={18} />}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] shadow-2xl">
          {user ? (
            <>
              <div className="border-b border-[var(--color-border)] px-4 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-900">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.username}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-semibold text-white">
                        {user.username?.charAt(0).toUpperCase() || "?"}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {user.fullName || user.username}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      @{user.username}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-1.5">
                <NavLink
                  to="/channel"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-300 transition hover:bg-[var(--color-overlay-subtle)] hover:text-white"
                >
                  <User size={18} />
                  <span>Your Channel</span>
                </NavLink>

                <NavLink
                  to="/settings"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-300 transition hover:bg-[var(--color-overlay-subtle)] hover:text-white"
                >
                  <Settings size={18} />
                  <span>Settings</span>
                </NavLink>
              </div>

              <div className="border-t border-[var(--color-border)] p-1.5">
                <button
                  onClick={() => {
                    setOpen(false);
                    setLogoutOpen(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-300 transition hover:bg-[var(--color-overlay-subtle)] hover:text-white"
                >
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            </>
          ) : (
            <div className="p-1.5">
              <NavLink
                to="/login"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-300 transition hover:bg-[var(--color-overlay-subtle)] hover:text-white"
              >
                <LogIn size={18} />
                <span>Login</span>
              </NavLink>

              <NavLink
                to="/register"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-300 transition hover:bg-[var(--color-overlay-subtle)] hover:text-white"
              >
                <UserPlus size={18} />
                <span>Register</span>
              </NavLink>
            </div>
          )}
        </div>
      )}

      {logoutOpen && (
        <LogoutConfirm
          onCancel={() => setLogoutOpen(false)}
          onConfirm={handleLogout}
        />
      )}
    </div>
  );
}

export default ProfileButton;
