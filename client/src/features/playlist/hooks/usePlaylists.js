import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../../app/providers/AuthProvider.jsx";
import {
  createPlaylist,
  getUserPlaylists,
  updatePlaylist,
  deletePlaylist,
  getPlaylistById,
  removeVideoFromPlaylist,
  togglePlaylistVisibility,
} from "../services/playlist.service.js";
import { extractPlaylist, normalizeVideo } from "../utils/playlist.utils.js";

export function usePlaylists() {
  const { user, loading: authLoading } = useAuth();

  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const userId = user?._id || user?.id;

  const fetchPlaylists = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError("");

    try {
      const response = await getUserPlaylists(userId);
      const result = response?.data;

      const playlistList = Array.isArray(result) ? result : result?.docs || [];

      setPlaylists(playlistList);
    } catch (err) {
      if (err.response?.status === 404) {
        setPlaylists([]);
      } else {
        setError(
          err.response?.data?.message ||
            "We couldn't load your playlists. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (authLoading) return;

    if (!userId) {
      setPlaylists([]);
      setLoading(false);
      return;
    }

    fetchPlaylists();
  }, [authLoading, userId, fetchPlaylists]);

  const handleCreatePlaylist = async (playlistData) => {
    await createPlaylist(playlistData);
    await fetchPlaylists();
  };

  const handleUpdatePlaylist = async (playlistToEdit, playlistData) => {
    if (!playlistToEdit) return;

    await updatePlaylist(playlistToEdit._id || playlistToEdit.id, playlistData);
    await fetchPlaylists();
  };

  const handleDeletePlaylist = async (playlistToDelete) => {
    if (!playlistToDelete) return;

    await deletePlaylist(playlistToDelete._id || playlistToDelete.id);
    await fetchPlaylists();
  };

  return {
    authLoading,
    playlists,
    loading,
    error,
    fetchPlaylists,
    handleCreatePlaylist,
    handleUpdatePlaylist,
    handleDeletePlaylist,
  };
}

export function usePlaylistDetails(playlistId) {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [removingVideoId, setRemovingVideoId] = useState("");
  const [visibilityLoading, setVisibilityLoading] = useState(false);

  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const currentUserId = user?._id || user?.id;

  const ownerId =
    typeof playlist?.owner === "object"
      ? playlist.owner?._id || playlist.owner?.id
      : playlist?.owner;

  const isOwner =
    Boolean(currentUserId) &&
    Boolean(ownerId) &&
    String(currentUserId) === String(ownerId);

  const owner =
    playlist?.owner && typeof playlist.owner === "object"
      ? playlist.owner
      : null;

  const videos = (playlist?.videosDetails || playlist?.videos || [])
    .map(normalizeVideo)
    .filter(Boolean);

  const totalVideos = playlist?.totalVideos ?? videos.length;

  const fetchPlaylist = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const response = await getPlaylistById(playlistId);
        const result = extractPlaylist(response);

        if (!result) {
          throw new Error("The playlist response was empty or invalid.");
        }

        setPlaylist(result);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load this playlist. Please try again.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [playlistId],
  );

  useEffect(() => {
    if (!authLoading) {
      fetchPlaylist();
    }
  }, [authLoading, fetchPlaylist]);

  const handleUpdatePlaylist = async (playlistData) => {
    try {
      await updatePlaylist(playlistId, playlistData);

      setActionError("");
      setNotice("Playlist updated successfully.");

      await fetchPlaylist(true);
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Unable to update this playlist.",
      );
    }
  };

  const handleDeletePlaylist = async () => {
    try {
      await deletePlaylist(playlistId);
      navigate("/playlists", { replace: true });
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Unable to delete this playlist.",
      );
    }
  };

  const handleToggleVisibility = async () => {
    if (visibilityLoading) return;

    setVisibilityLoading(true);
    setActionError("");
    setNotice("");

    try {
      await togglePlaylistVisibility(playlistId);

      setNotice("Playlist visibility updated.");
      await fetchPlaylist(true);
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Unable to change playlist visibility.",
      );
    } finally {
      setVisibilityLoading(false);
    }
  };

  const handleRemoveVideo = async (video) => {
    const videoId = video?.id || video?._id;

    if (!videoId || removingVideoId) return;

    setRemovingVideoId(String(videoId));
    setActionError("");
    setNotice("");

    try {
      await removeVideoFromPlaylist(videoId, playlistId);

      setPlaylist((previous) => {
        if (!previous) return previous;

        const filterVideo = (item) =>
          String(item?._id || item?.id || item) !== String(videoId);

        return {
          ...previous,
          videos: Array.isArray(previous.videos)
            ? previous.videos.filter(filterVideo)
            : previous.videos,
          videosDetails: Array.isArray(previous.videosDetails)
            ? previous.videosDetails.filter(filterVideo)
            : previous.videosDetails,
          totalVideos: Math.max(0, (previous.totalVideos ?? videos.length) - 1),
        };
      });

      setNotice("Video removed from playlist.");
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          "Unable to remove this video from the playlist.",
      );
    } finally {
      setRemovingVideoId("");
    }
  };

  return {
    authLoading,
    playlist,
    loading,
    error,
    refreshing,
    removingVideoId,
    visibilityLoading,
    actionError,
    notice,
    isOwner,
    owner,
    videos,
    totalVideos,
    fetchPlaylist,
    handleUpdatePlaylist,
    handleDeletePlaylist,
    handleToggleVisibility,
    handleRemoveVideo,
  };
}
