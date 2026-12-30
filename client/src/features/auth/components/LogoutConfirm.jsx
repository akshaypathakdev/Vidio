function LogoutConfirm({
  onConfirm,
  onCancel,
  text = "Logout",
}) {
  return (
    <div
      className="
        fixed
        inset-0
        z-[100]
        flex
        items-center
        justify-center
        bg-[var(--color-overlay-backdrop)]
        px-4
      "
    >
      <div
        className="
          w-full
          max-w-sm
          rounded-xl
          border
          border-[var(--color-border)]
          bg-[var(--color-background)]
          p-5
          shadow-2xl
        "
      >
        <h2 className="text-lg font-semibold text-white">
          {text}?
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          Are you sure you want to {text.toLowerCase()}?
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="
              rounded-lg
              px-4
              py-2
              text-sm
              text-gray-300
              transition
              hover:bg-[var(--color-overlay-subtle)]
              hover:text-white
            "
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="
              rounded-lg
              bg-red-600
              px-4
              py-2
              text-sm
              font-medium
              text-white
              transition
              hover:bg-[var(--color-primary-hover)]
            "
          >
            {text}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LogoutConfirm;
