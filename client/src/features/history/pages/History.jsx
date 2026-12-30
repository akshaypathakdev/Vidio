import HistorySection from "../components/HistorySection.jsx";
import { useWatchHistory } from "../hooks/useWatchHistory.js";

function History() {
  const {
    history,
    loading,
    clearing,
    error,
    groupedHistory,
    handleClearHistory,
    handleRemoveVideo,
  } = useWatchHistory();

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-white">
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">

        {/* Page heading */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              History
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Videos you've watched recently
            </p>
          </div>

          {/* Clear history */}
          <button
            type="button"
            onClick={handleClearHistory}
            disabled={
              clearing ||
              history.length === 0
            }
            className="
              hidden
              rounded-lg
              border
              border-[var(--color-border)]
              px-4
              py-2
              text-sm
              font-medium
              text-gray-400
              transition
              hover:border-red-600/40
              hover:bg-red-600/10
              hover:text-red-500
              disabled:cursor-not-allowed
              disabled:opacity-40
              sm:block
            "
          >
            {clearing
              ? "Clearing..."
              : "Clear history"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="
              mb-8
              rounded-xl
              border
              border-red-500/20
              bg-red-500/10
              px-4
              py-3
              text-sm
              text-red-400
            "
          >
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="py-16 text-center text-sm text-gray-500">
            Loading your history...
          </div>
        )}

        {/* Empty history */}
        {!loading &&
          !error &&
          history.length === 0 && (
            <div
              className="
                flex
                min-h-80
                items-center
                justify-center
                rounded-2xl
                border
                border-dashed
                border-[var(--color-border)]
                bg-[var(--color-surface)]
                px-6
                text-center
              "
            >
              <div>
                <h2 className="text-xl font-semibold">
                  No watch history
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  Videos you watch will appear here.
                </p>
              </div>
            </div>
          )}

        {/* History */}
        {!loading && history.length > 0 && (
          <>
            <HistorySection
              title="Today"
              items={groupedHistory.today}
              onRemove={handleRemoveVideo}
            />

            <HistorySection
              title="Yesterday"
              items={groupedHistory.yesterday}
              onRemove={handleRemoveVideo}
            />

            <HistorySection
              title="Earlier"
              items={groupedHistory.earlier}
              onRemove={handleRemoveVideo}
            />
          </>
        )}
      </main>
    </div>
  );
}

export default History;