import { Link } from "react-router-dom";
import { useVideoSubscription } from "../hooks/useVideoInteractions.js";

function VideoChannel({ video }) {
  const channel = video.owner;
  const {
    isOwner,
    isSubscribed,
    loading,
    checkingSubscription,
    handleSubscribe,
  } = useVideoSubscription(channel);

  return (
    <div className="flex items-center gap-3">
      <Link to={`/channel/${channel.username}`}>
        <img
          src={channel.avatar}
          alt={channel.fullName}
          className="h-10 w-10 rounded-full object-cover"
        />
      </Link>

      <div className="min-w-0">
        <Link
          to={`/channel/${channel.username}`}
          className="
            block
            truncate
            text-sm
            font-semibold
            text-white
            hover:underline
          "
        >
          {channel.fullName}
        </Link>

        <p className="text-xs text-gray-400">@{channel.username}</p>
      </div>

      {!isOwner && (
        <button
          type="button"
          onClick={handleSubscribe}
          disabled={loading || checkingSubscription}
          className={`ml-6 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            isSubscribed
              ? "bg-gray-800 text-white hover:bg-gray-700"
              : "bg-red-600 text-white hover:bg-[var(--color-primary-hover)]"
          } disabled:cursor-not-allowed disabled:opacity-60`}
        >
          {checkingSubscription
            ? "Loading..."
            : isSubscribed
              ? "Subscribed"
              : "Subscribe"}
        </button>
      )}
    </div>
  );
}

export default VideoChannel;
