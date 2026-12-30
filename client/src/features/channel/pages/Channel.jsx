import ChannelLoading from "../components/ChannelLoading.jsx";
import ChannelLoggedOut from "../components/ChannelLoggedOut.jsx";
import ChannelHeader from "../components/ChannelHeader.jsx";
import ChannelTabs from "../components/ChannelTabs.jsx";
import ChannelVideos from "../components/ChannelVideos.jsx";
import ChannelPlaylists from "../components/ChannelPlaylists.jsx";
import ChannelAbout from "../components/ChannelAbout.jsx";

import { formatCount } from "../utils/channel.utils.js";
import { useChannelData } from "../hooks/useChannelData.js";

function Channel() {
  const {
    user,
    authLoading,
    channel,
    stats,
    videos,
    playlists,
    about,
    loading,
    error,
    activeTab,
    handleTabChange,
    handleAboutUpdate,
  } = useChannelData();

  if (authLoading || loading) {
    return <ChannelLoading />;
  }

  if (!user) {
    return <ChannelLoggedOut />;
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-white">
      <main className="min-w-0 flex-1 px-6 py-8 lg:px-10">
        <ChannelHeader
          channel={channel}
          stats={stats}
          formatCount={formatCount}
          isOwner={true}
        />

        <ChannelTabs activeTab={activeTab} onTabChange={handleTabChange} />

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

        {activeTab === "Videos" && (
          <ChannelVideos
            videos={videos}
            channel={channel}
            formatCount={formatCount}
            isOwner={true}
          />
        )}

        {activeTab === "Tweets" && (
          <section className="mt-8 text-sm text-gray-500">
            Tweets coming soon.
          </section>
        )}

        {activeTab === "Playlists" && (
          <ChannelPlaylists
            playlists={playlists}
            channel={channel}
            isOwner={true}
          />
        )}

        {activeTab === "About" && (
          <ChannelAbout
            about={about}
            onAboutUpdate={handleAboutUpdate}
            isOwner={true}
          />
        )}
      </main>
    </div>
  );
}

export default Channel;
