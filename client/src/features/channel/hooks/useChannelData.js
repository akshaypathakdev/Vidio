import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "../../../app/providers/AuthProvider.jsx";

import {
  getCurrentUserStats,
  getChannelVideos,
  getChannelPlaylists,
  getUserChannel,
  getUserChannelVideos,
  getUserChannelPlaylists,
  getChannelStats,
  toggleSubscription,
} from "../services/channel.service.js";

const INITIAL_STATS = {
  subscribers: 0,
  totalVideos: 0,
  totalViews: 0,
  totalLikes: 0,
};

export function useChannelData() {
  const { user, loading: authLoading } = useAuth();

  const [stats, setStats] = useState(INITIAL_STATS);
  const [videos, setVideos] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [about, setAbout] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("Videos");

  const channel = useMemo(
    () => ({
      name: user?.fullName || user?.username || "",
      username: user?.username ? `@${user.username}` : "",
      avatar: user?.avatar,
      cover: user?.coverImage,
      about,
      initial: (user?.fullName || user?.username || "?")
        .charAt(0)
        .toUpperCase(),
    }),
    [user, about],
  );

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setLoading(false);
      return;
    }

    setAbout(user.about || "");

    const controller = new AbortController();

    async function fetchChannelData() {
      try {
        setLoading(true);
        setError("");

        const [statsData, videosData, playlistsData] = await Promise.all([
          getCurrentUserStats(controller.signal),
          getChannelVideos(controller.signal),
          getChannelPlaylists(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setStats(statsData || {});
        setVideos(Array.isArray(videosData) ? videosData : []);
        setPlaylists(Array.isArray(playlistsData) ? playlistsData : []);
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error("Failed to fetch channel data:", err);

        setError(
          err.response?.data?.message || "Unable to load channel information.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchChannelData();

    return () => controller.abort();
  }, [user, authLoading]);

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
  }, []);

  const handleAboutUpdate = useCallback((updatedAbout) => {
    setAbout(updatedAbout);
  }, []);

  return {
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
  };
}

export function useUserChannel(username) {
  const { user, loading: authLoading } = useAuth();

  const [channelData, setChannelData] = useState(null);
  const [videos, setVideos] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("Videos");
  const [subscribing, setSubscribing] = useState(false);

  const isOwner = Boolean(
    user?._id &&
    channelData?._id &&
    user._id.toString() === channelData._id.toString(),
  );

  const isSubscribed = Boolean(channelData?.isSubscribed);

  const channel = useMemo(
    () => ({
      ...channelData,
      name: channelData?.fullName || channelData?.username || "",
      username: channelData?.username ? `@${channelData.username}` : "",
      avatar: channelData?.avatar,
      cover: channelData?.coverImage,
      about: channelData?.about || "",
      initial: (channelData?.fullName || channelData?.username || "?")
        .charAt(0)
        .toUpperCase(),
    }),
    [channelData],
  );

  // Fetch channel data
  useEffect(() => {
    if (authLoading) return;

    if (!username) {
      setChannelData(null);
      setVideos([]);
      setPlaylists([]);
      setStats(INITIAL_STATS);
      setError("Channel not found.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function fetchChannelData() {
      try {
        setLoading(true);
        setError("");

        setChannelData(null);
        setVideos([]);
        setPlaylists([]);
        setStats(INITIAL_STATS);

        // Fetch channel information first
        const channelResponse = await getUserChannel(
          username,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        if (!channelResponse?._id) {
          throw new Error("Channel not found.");
        }

        setChannelData(channelResponse);

        // Fetch videos, playlists, and public stats concurrently
        const [videosResult, playlistsResult, statsResult] =
          await Promise.allSettled([
            getUserChannelVideos(username, controller.signal),
            getUserChannelPlaylists(username, controller.signal),
            getChannelStats(channelResponse._id, controller.signal),
          ]);

        if (controller.signal.aborted) return;

        // Videos
        if (videosResult.status === "fulfilled") {
          const data = videosResult.value;

          setVideos(Array.isArray(data) ? data : data?.docs || []);
        } else {
          console.error("Failed to fetch channel videos:", videosResult.reason);
        }

        // Playlists
        if (playlistsResult.status === "fulfilled") {
          const data = playlistsResult.value;

          setPlaylists(Array.isArray(data) ? data : data?.docs || []);
        } else {
          console.error(
            "Failed to fetch channel playlists:",
            playlistsResult.reason,
          );
        }

        // Public channel statistics
        if (statsResult.status === "fulfilled") {
          setStats({
            ...INITIAL_STATS,
            ...statsResult.value,
          });
        } else {
          console.error("Failed to fetch channel stats:", statsResult.reason);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error("Failed to fetch user channel:", err);

        setChannelData(null);
        setVideos([]);
        setPlaylists([]);
        setStats(INITIAL_STATS);

        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load channel information.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchChannelData();

    return () => controller.abort();
  }, [username, authLoading]);

  // Handle tab changes
  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
  }, []);

  // Handle subscription
  const handleSubscribe = useCallback(async () => {
    if (!user || !channelData?._id || isOwner || subscribing) {
      return;
    }

    try {
      setSubscribing(true);
      setError("");

      const result = await toggleSubscription(channelData._id);

      const subscribed = result?.isSubscribed ?? result?.subscribed;

      if (typeof subscribed !== "boolean") {
        throw new Error("Invalid subscription response.");
      }

      setChannelData((previous) =>
        previous ? { ...previous, isSubscribed: subscribed } : previous,
      );

      setStats((previous) => ({
        ...previous,
        subscribers: Math.max(0, previous.subscribers + (subscribed ? 1 : -1)),
      }));
    } catch (err) {
      console.error("Failed to toggle subscription:", err);

      setError(err.response?.data?.message || "Unable to update subscription.");
    } finally {
      setSubscribing(false);
    }
  }, [user, channelData?._id, isOwner, subscribing]);

  return {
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
  };
}
