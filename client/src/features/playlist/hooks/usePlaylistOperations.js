import { useCallback, useEffect, useState } from "react";

import { useAuth } from "../../../app/providers/AuthProvider.jsx";
import {
  getPendingPlaylistInvitations,
  getSentPendingPlaylistInvitations,
  acceptPlaylistInvitation,
  rejectPlaylistInvitation,
  cancelPlaylistInvitation,
  getPlaylistCollaborators,
  removePlaylistCollaborator,
} from "../services/collab.service.js";
import {
  getUserPlaylists,
  addVideoToPlaylist,
} from "../services/playlist.service.js";

function getInvitations(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.docs)) return payload.docs;
  if (Array.isArray(payload?.invitations)) return payload.invitations;
  if (Array.isArray(payload?.data?.docs)) return payload.data.docs;
  if (Array.isArray(payload?.data)) return payload.data;

  return [];
}

function getId(item) {
  const id = item?._id ?? item?.id ?? item?.invitationId;
  return id == null ? "" : String(id);
}

export function usePlaylistInvitations() {
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [processingId, setProcessingId] = useState("");

  const fetchInvitations = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");
    setNotice("");

    try {
      const [receivedResult, sentResult] = await Promise.all([
        getPendingPlaylistInvitations(),
        getSentPendingPlaylistInvitations(),
      ]);

      setReceived(getInvitations(receivedResult));
      setSent(getInvitations(sentResult));
    } catch (err) {
      console.error(
        "Failed to fetch playlist invitations:",
        err.response?.data || err,
      );

      setError(
        err.response?.data?.message ||
          "Couldn't load your playlist invitations.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  const handleInvitationAction = async (invitation, action) => {
    const invitationId = getId(invitation);

    if (!invitationId || processingId) return;

    setProcessingId(invitationId);
    setError("");
    setNotice("");

    try {
      if (action === "accept") {
        await acceptPlaylistInvitation(invitationId);
        setReceived((current) =>
          current.filter((item) => getId(item) !== invitationId),
        );
        setNotice(
          "Invitation accepted. You can now collaborate on the playlist.",
        );
      } else if (action === "reject") {
        await rejectPlaylistInvitation(invitationId);
        setReceived((current) =>
          current.filter((item) => getId(item) !== invitationId),
        );
        setNotice("Invitation declined.");
      } else {
        await cancelPlaylistInvitation(invitationId);
        setSent((current) =>
          current.filter((item) => getId(item) !== invitationId),
        );
        setNotice("Sent invitation cancelled.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Couldn't ${
            action === "accept"
              ? "accept"
              : action === "reject"
                ? "decline"
                : "cancel"
          } the invitation.`,
      );
    } finally {
      setProcessingId("");
    }
  };

  return {
    received,
    sent,
    loading,
    refreshing,
    error,
    notice,
    processingId,
    fetchInvitations,
    handleInvitationAction,
  };
}

function getCollaborators(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.docs)) return payload.docs;
  if (Array.isArray(payload?.collaborators)) return payload.collaborators;
  if (Array.isArray(payload?.users)) return payload.users;
  if (Array.isArray(payload?.data?.docs)) return payload.data.docs;
  if (Array.isArray(payload?.data)) return payload.data;

  return [];
}

function getCollaboratorUser(item) {
  return (
    item?.userDetails ??
    item?.user ??
    item?.collaborator ??
    item?.collaboratorUser ??
    item
  );
}

function getUserId(user) {
  const id = user?._id ?? user?.id ?? user?.userId;
  return id == null ? "" : String(id);
}

export function usePlaylistCollaborators(playlistId) {
  const [collaborators, setCollaborators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingUserId, setRemovingUserId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchCollaborators = useCallback(async () => {
    if (!playlistId) {
      setCollaborators([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await getPlaylistCollaborators(playlistId);
      const list = getCollaborators(result);

      setCollaborators(list);
    } catch (err) {
      console.error(
        "Failed to fetch playlist collaborators:",
        err.response?.data || err,
      );

      setError(
        err.response?.data?.message || "Couldn't load playlist collaborators.",
      );
    } finally {
      setLoading(false);
    }
  }, [playlistId]);

  useEffect(() => {
    fetchCollaborators();
  }, [fetchCollaborators]);

  async function handleRemove(user, userId) {
    const name = user.fullName || user.username || "this collaborator";

    if (
      removingUserId !== null ||
      !window.confirm(`Remove ${name} from this playlist?`)
    ) {
      return;
    }

    setRemovingUserId(userId);
    setError("");
    setNotice("");

    try {
      await removePlaylistCollaborator(playlistId, userId);

      setCollaborators((current) =>
        current.filter(
          (item) => getUserId(getCollaboratorUser(item)) !== userId,
        ),
      );
      setNotice(`${name} was removed from the playlist.`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Couldn't remove this collaborator.",
      );
    } finally {
      setRemovingUserId(null);
    }
  }

  return {
    collaborators,
    loading,
    removingUserId,
    error,
    notice,
    fetchCollaborators,
    handleRemove,
  };
}

export function useAddToPlaylist(video) {
  const { user } = useAuth();

  const [playlists, setPlaylists] = useState([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const videoId = typeof video === "string" ? video : video?._id || video?.id;
  const userId = user?._id || user?.id;

  useEffect(() => {
    let cancelled = false;

    async function fetchPlaylists() {
      if (!userId) {
        setError("Please sign in to add videos to playlists.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await getUserPlaylists(userId);

        if (!cancelled) {
          const candidates = [
            response?.data?.docs,
            response?.data?.data?.docs,
            response?.data?.playlists,
            response?.data?.data?.playlists,
            response?.docs,
            response?.playlists,
            response?.data,
            response,
          ];
          setPlaylists(candidates.find(Array.isArray) || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Unable to load your playlists. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchPlaylists();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const handleAdd = async (playlistId) => {
    if (!videoId || !playlistId || adding) return;

    setAdding(true);
    setError("");
    setSuccess("");

    try {
      await addVideoToPlaylist(videoId, playlistId);
      setSuccess("Video added to playlist.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to add this video to the playlist.",
      );
    } finally {
      setAdding(false);
    }
  };

  return {
    playlists,
    selectedPlaylistId,
    setSelectedPlaylistId,
    loading,
    adding,
    error,
    success,
    handleAdd,
  };
}
