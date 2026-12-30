import { Link } from "react-router-dom";
import AddToPlaylistDialog from "../../playlist/components/AddVideoToPlaylistDialog.jsx";
import VideoCard from "../../../shared/components/video/VideoCard.jsx";
import { useWatchLater } from "../../video/hooks/useVideoInteractions.js";
import EmptyVideos from "./EmptyVideos.jsx";

function ChannelVideos({ videos, channel, formatCount, isOwner = false }) {
  return (
    <section className="mt-8">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Videos</h2>

          <p className="mt-1 text-sm text-gray-500">
            {isOwner
              ? "Videos uploaded to your channel"
              : `Videos uploaded by ${channel.name}`}
          </p>
        </div>

        {isOwner && (
          <Link
            to="/video/upload"
            className="
              shrink-0
              rounded-xl
              border
              border-[var(--color-border)]
              bg-[var(--color-surface)]
              px-4
              py-2
              text-sm
              font-medium
              text-gray-300
              transition
              hover:bg-[var(--color-overlay-hover)]
              hover:text-white
            "
          >
            Upload Video
          </Link>
        )}
      </div>

      {videos.length > 0 ? (
        <div
          className="
            grid
            grid-cols-1
            gap-x-5
            gap-y-8
            sm:grid-cols-2
            lg:grid-cols-3
            xl:grid-cols-4
          "
        >
          {videos.map((video) => (
            <VideoCard
              key={video._id}
              variant="default"
              isOwner={isOwner}
              video={{
                id: video._id,
                thumbnail: video.thumbnail,
                title: video.title,
                channel: channel.username ?? channel.name,
                avatar: channel.avatar ?? "",
                views: `${formatCount(video.views)} views`,
                uploaded: new Date(video.createdAt).toLocaleDateString(),
                duration: video.duration,
              }}
              useWatchLater={useWatchLater}
              AddToPlaylistDialog={AddToPlaylistDialog}
            />
          ))}
        </div>
      ) : (
        <EmptyVideos isOwner={isOwner} />
      )}
    </section>
  );
}

export default ChannelVideos;
