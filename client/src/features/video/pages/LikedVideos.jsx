import { RefreshCw } from "lucide-react";

import LikedVideosHeader from "../components/liked/LikedVideosHeader.jsx";
import LikedVideosGrid from "../components/liked/LikedVideosGrid.jsx";

import { useLikedVideos } from "../hooks/useVideoPages.js";

function LikedVideos() {
  const {
    videos,
    loading,
    error,
    removingVideoId,
    fetchLikedVideos,
    handleRemoveVideo,
  } = useLikedVideos();

  return (
    <main className="min-h-screen bg-[var(--color-background)] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px]">
        <LikedVideosHeader count={videos.length} />

        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            <p>{error}</p>

            <button
              type="button"
              onClick={fetchLikedVideos}
              className="inline-flex items-center gap-2 font-medium hover:text-white"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div
            className="flex min-h-72 items-center justify-center"
            role="status"
          >
            <div className="flex flex-col items-center gap-3 text-gray-400">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-primary)]" />
              <p className="text-sm">Loading liked videos...</p>
            </div>
          </div>
        ) : (
          <LikedVideosGrid
            videos={videos}
            onRemove={handleRemoveVideo}
            removingVideoId={removingVideoId}
          />
        )}
      </div>
    </main>
  );
}

export default LikedVideos;
