import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

function PasswordInput({
  id,
  label = "Password",
  value = "",
  onChange,
  placeholder,
  autoComplete,
  disabled = false,
}) {
  const [showPassword, setShowPassword] = useState(false);

  const passwordLabel = (label ?? "Password").toString();

  return (
    <div>
      <label
        htmlFor={id}
        className="
          mb-2
          block
          text-sm
          font-medium
          text-gray-200
        "
      >
        {passwordLabel}
      </label>

      <div className="relative">
        <input
          id={id}
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          required
          className="
            h-11
            w-full
            rounded-xl
            border
            border-[var(--color-border)]
            bg-[var(--color-background)]
            px-4
            pr-12
            text-sm
            text-white
            outline-none
            placeholder:text-gray-500
            transition
            focus:border-red-600
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        />

        <button
          type="button"
          onClick={() => setShowPassword((current) => !current)}
          disabled={disabled}
          className="
            absolute
            right-3
            top-1/2
            -translate-y-1/2
            text-gray-500
            transition
            hover:text-white
            disabled:cursor-not-allowed
          "
          aria-label={
            showPassword
              ? `Hide ${passwordLabel.toLowerCase()}`
              : `Show ${passwordLabel.toLowerCase()}`
          }
        >
          {showPassword ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

export default PasswordInput;
