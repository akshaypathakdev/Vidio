import { RefreshCw, Video } from "lucide-react";

import AddToPlaylistDialog from "../../playlist/components/AddVideoToPlaylistDialog.jsx";
import VideoCard from "../../../shared/components/video/VideoCard.jsx";
import { useWatchLater } from "../hooks/useVideoInteractions.js";
import { useMyVideos } from "../hooks/useVideoPages.js";

function YourVideos() {
  const { videos, loading, error, fetchMyVideos } = useMyVideos();

  return (
    <main className="min-h-screen bg-[var(--color-background)] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px]">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold sm:text-3xl">Your Videos</h1>

          <p className="mt-2 text-sm text-gray-400">
            Manage and revisit videos you've uploaded.
          </p>

          {!loading && !error && (
            <p className="mt-3 text-sm text-gray-500">
              {videos.length} {videos.length === 1 ? "video" : "videos"}
            </p>
          )}
        </div>

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            <p>{error}</p>

            <button
              type="button"
              onClick={fetchMyVideos}
              className="inline-flex items-center gap-2 font-medium hover:text-white"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        )}

        {/* Loading state */}
        {loading ? (
          <div
            className="flex min-h-72 items-center justify-center"
            role="status"
          >
            <div className="flex flex-col items-center gap-3 text-gray-400">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-primary)]" />
              <p className="text-sm">Loading your videos...</p>
            </div>
          </div>
        ) : !error && videos.length === 0 ? (
          /* Empty state */
          <div className="flex min-h-72 flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-overlay-subtle)]">
              <Video size={28} className="text-gray-400" />
            </div>

            <h2 className="text-lg font-semibold">
              You haven't uploaded any videos yet
            </h2>

            <p className="mt-2 max-w-sm text-sm text-gray-400">
              Your published videos will appear here once they're ready.
            </p>
          </div>
        ) : !error ? (
          /* Video grid */
          <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {videos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                isOwner
                useWatchLater={useWatchLater}
                AddToPlaylistDialog={AddToPlaylistDialog}
              />
            ))}
          </div>
        ) : null}
      </div>
    </main>
  );
}

export default YourVideos;
