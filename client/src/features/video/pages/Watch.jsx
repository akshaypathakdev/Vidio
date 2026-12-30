import { Link, useParams } from "react-router-dom";
import VideoPlayer from "../components/VideoPlayer.jsx";
import VideoChannel from "../components/VideoChannel.jsx";
import VideoActions from "../components/VideoActions.jsx";
import VideoDescription from "../components/VideoDescription.jsx";
import RecommendedVideos from "../components/RecommendedVideos.jsx";
import CommentSection from "../../comments/components/CommentSection.jsx";
import { useVideo } from "../hooks/useVideoPages.js";

function Watch() {
  const { videoId } = useParams();

  const { video, loading, error } = useVideo(videoId);

  /*
   * Loading state
   */
  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] text-white">
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          <div
            className="
              aspect-video
              w-full
              animate-pulse
              rounded-xl
              bg-[var(--color-surface)]
            "
          />

          <div
            className="
              mt-5
              h-7
              w-3/4
              animate-pulse
              rounded
              bg-[var(--color-surface)]
            "
          />

          <div
            className="
              mt-3
              h-4
              w-1/4
              animate-pulse
              rounded
              bg-[var(--color-surface)]
            "
          />
        </main>
      </div>
    );
  }

  /*
   * Error state
   */
  if (error || !video) {
    return (
      <div
        className="
          flex
          min-h-screen
          items-center
          justify-center
          bg-[var(--color-background)]
          px-4
          text-white
        "
      >
        <div className="text-center">
          <h1 className="text-xl font-semibold">Unable to load video</h1>

          <p className="mt-2 text-sm text-gray-500">
            {error || "Video not found."}
          </p>

          <Link
            to="/"
            className="
              mt-5
              inline-block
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
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-white">
      <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        <div
          className="
            grid
            gap-8
            xl:grid-cols-[minmax(0,1fr)_360px]
          "
        >
          {/* Main content */}
          <section className="min-w-0">
            {/* Video player */}
            <VideoPlayer videoId={videoId} />

            {/* Video information */}
            <div className="mt-5">
              {/* Title */}
              <h1
                className="
                  text-xl
                  font-semibold
                  leading-7
                  sm:text-2xl
                "
              >
                {video.title}
              </h1>

              {/* Views + date */}
              <div
                className="
                  mt-3
                  flex
                  flex-wrap
                  items-center
                  gap-x-3
                  gap-y-1
                  text-sm
                  text-gray-500
                "
              >
                <span>{video.views?.toLocaleString() || 0} views</span>

                <span>·</span>

                <span>{new Date(video.createdAt).toLocaleDateString()}</span>
              </div>

              {/* Channel + actions */}
              <div
                className="
                  mt-5
                  flex
                  flex-col
                  gap-5
                  border-b
                  border-[var(--color-border)]
                  pb-5
                  sm:flex-row
                  sm:items-center
                  sm:justify-between
                "
              >
                <VideoChannel video={video} />

                <VideoActions video={video} />
              </div>

              {/* Description */}
              <VideoDescription description={video.description} />

              {/* Comments */}
              <CommentSection videoId={videoId} />
            </div>
          </section>

          {/* Recommended videos */}
          <RecommendedVideos />
        </div>
      </main>
    </div>
  );
}

export default Watch;
