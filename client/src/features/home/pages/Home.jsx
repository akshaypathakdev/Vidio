import AddToPlaylistDialog from "../../playlist/components/AddVideoToPlaylistDialog.jsx";
import VideoCard from "../../../shared/components/video/VideoCard.jsx";
import { useWatchLater } from "../../video/hooks/useVideoInteractions.js";
import { useHomeFeed } from "../hooks/useHomeFeed.js";

function Home() {
  const {
    videos,
    loading,
    loadingMore,
    error,
    loadMoreError,
    hasMore,
    loadMoreRef,
    fetchFeed,
    fetchNextPage,
  } = useHomeFeed();

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-white">
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <section className="mt-6">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-xl font-semibold">Explore</h1>

            <button
              onClick={fetchFeed}
              disabled={loading}
              className="rounded-lg border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh feed"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {loading ? (
              <div className="col-span-full py-20 text-center text-zinc-500">
                Loading videos...
              </div>
            ) : error && videos.length === 0 ? (
              <div className="col-span-full py-20 text-center text-red-400">
                <p>{error}</p>
                <button
                  onClick={fetchFeed}
                  className="mt-4 text-white underline underline-offset-4"
                >
                  Try again
                </button>
              </div>
            ) : videos.length > 0 ? (
              videos.map((video) => (
                <VideoCard
                  key={video._id}
                  video={video}
                  useWatchLater={useWatchLater}
                  AddToPlaylistDialog={AddToPlaylistDialog}
                />
              ))
            ) : (
              <div className="col-span-full py-20 text-center text-zinc-500">
                No videos available yet.
              </div>
            )}
          </div>

          {/* Infinite scroll trigger */}
          {!loading && hasMore && !loadMoreError && (
            <div
              ref={loadMoreRef}
              className="flex justify-center py-10 text-sm text-zinc-500"
            >
              {loadingMore && "Loading more videos..."}
            </div>
          )}

          {/* Error loading the next page */}
          {!loading && loadMoreError && videos.length > 0 && (
            <div className="py-8 text-center text-zinc-400">
              <p>{loadMoreError}</p>
              <button
                onClick={fetchNextPage}
                disabled={loadingMore}
                className="mt-3 text-white underline underline-offset-4 disabled:opacity-50"
              >
                {loadingMore ? "Retrying..." : "Retry"}
              </button>
            </div>
          )}

          {/* End of feed */}
          {!loading && !hasMore && videos.length > 0 && (
            <p className="py-10 text-center text-sm text-zinc-500">
              You've reached the end.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}

export default Home;
