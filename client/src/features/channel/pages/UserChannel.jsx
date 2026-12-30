import { useParams } from "react-router-dom";
import ChannelLoading from "../components/ChannelLoading.jsx";
import ChannelHeader from "../components/ChannelHeader.jsx";
import ChannelTabs from "../components/ChannelTabs.jsx";
import ChannelVideos from "../components/ChannelVideos.jsx";
import ChannelPlaylists from "../components/ChannelPlaylists.jsx";
import ChannelAbout from "../components/ChannelAbout.jsx";

import { formatCount } from "../utils/channel.utils.js";
import { useUserChannel } from "../hooks/useChannelData.js";

function UserChannel() {
  const { username } = useParams();
  const {
    authLoading,
    channel,
    channelData,
    stats,
    videos,
    playlists,
    loading,
    error,
    activeTab,
    isOwner,
    isSubscribed,
    subscribing,
    handleTabChange,
    handleSubscribe,
  } = useUserChannel(username);

  // Loading state
  if (authLoading || loading) {
    return <ChannelLoading />;
  }

  // Channel not found
  if (!channelData) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-white">
        <p role="alert" className="text-sm text-red-400">
          {error || "Channel not found."}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-white">
      <main className="min-w-0 flex-1 px-6 py-8 lg:px-10">
        {/* Channel Header */}
        <ChannelHeader
          channel={channel}
          stats={stats}
          formatCount={formatCount}
          isOwner={isOwner}
          isSubscribed={isSubscribed}
          onSubscribe={handleSubscribe}
          subscribing={subscribing}
        />

        {/* Channel Navigation */}
        <ChannelTabs activeTab={activeTab} onTabChange={handleTabChange} />

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="
              mt-8 rounded-xl border border-red-500/20
              bg-red-500/10 px-4 py-3 text-sm text-red-400
            "
          >
            {error}
          </div>
        )}

        {/* Videos */}
        {activeTab === "Videos" && (
          <ChannelVideos
            videos={videos}
            channel={channel}
            formatCount={formatCount}
            isOwner={isOwner}
          />
        )}

        {/* Tweets */}
        {activeTab === "Tweets" && (
          <section className="mt-8 text-sm text-gray-500">
            Tweets coming soon.
          </section>
        )}

        {/* Playlists */}
        {activeTab === "Playlists" && (
          <ChannelPlaylists
            playlists={playlists}
            channel={channel}
            isOwner={isOwner}
          />
        )}

        {/* About */}
        {activeTab === "About" && (
          <ChannelAbout about={channelData.about || ""} isOwner={isOwner} />
        )}
      </main>
    </div>
  );
}

export default UserChannel;
