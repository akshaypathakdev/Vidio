import { Pencil, X, Check } from "lucide-react";
import { useChannelAbout } from "../hooks/useChannelActions.js";

function ChannelAbout({
  about = "",
  onAboutUpdate,
  isOwner = false,
}) {
  const {
    isEditing,
    value,
    setValue,
    saving,
    error,
    handleEdit,
    handleCancel,
    handleSave,
  } = useChannelAbout(about, onAboutUpdate, isOwner);

  return (
    <section className="mt-8">
      <div
        className="
          max-w-3xl
          rounded-2xl
          border
          border-[var(--color-border)]
          bg-white/[0.02]
          p-6
        "
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-white">
            About
          </h2>

          {isOwner && !isEditing && (
            <button
              type="button"
              onClick={handleEdit}
              className="
                inline-flex
                items-center
                gap-2
                rounded-lg
                border
                border-[var(--color-border)]
                bg-[var(--color-overlay-subtle)]
                px-3
                py-2
                text-sm
                font-medium
                text-gray-300
                transition
                hover:bg-[var(--color-overlay-hover)]
                hover:text-white
              "
            >
              <Pencil size={15} />
              Edit
            </button>
          )}
        </div>

        {isEditing && isOwner ? (
          <div className="mt-5">
            <textarea
              value={value}
              onChange={(e) => {
                setValue(e.target.value);

                if (error) {
                  setError("");
                }
              }}
              maxLength={5000}
              rows={8}
              autoFocus
              placeholder="Tell people a little about yourself..."
              className="
                w-full
                resize-y
                rounded-xl
                border
                border-[var(--color-border)]
                bg-black/20
                px-4
                py-3
                text-sm
                leading-6
                text-white
                outline-none
                placeholder:text-gray-600
                focus:border-red-600/60
              "
            />

            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-gray-500">
                {value.length}/5000
              </span>

              {error && (
                <span className="text-xs text-red-400">
                  {error}
                </span>
              )}
            </div>

            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="
                  inline-flex
                  items-center
                  gap-2
                  rounded-lg
                  border
                  border-[var(--color-border)]
                  px-4
                  py-2
                  text-sm
                  font-medium
                  text-gray-400
                  transition
                  hover:bg-[var(--color-overlay-subtle)]
                  hover:text-white
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <X size={15} />
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="
                  inline-flex
                  items-center
                  gap-2
                  rounded-lg
                  bg-red-600
                  px-4
                  py-2
                  text-sm
                  font-semibold
                  text-white
                  transition
                  hover:bg-[var(--color-primary-hover)]
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <Check size={15} />
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            {about ? (
              <p className="whitespace-pre-wrap text-sm leading-7 text-gray-300">
                {about}
              </p>
            ) : (
              <p className="text-sm text-gray-500">
                {isOwner
                  ? "You haven't added an About section yet."
                  : "This channel hasn't added an About section yet."}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default ChannelAbout;