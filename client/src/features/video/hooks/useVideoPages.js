import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getLikedVideos,
  toggleVideoLike,
  getWatchLaterVideos,
  removeFromWatchLater,
  getMyVideos,
  getVideo,
  updateVideo,
  togglePublishStatus,
  deleteVideo,
} from "../services/video.service.js";

export function useLikedVideos() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingVideoId, setRemovingVideoId] = useState(null);

  const fetchLikedVideos = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getLikedVideos();

      const likedVideos = Array.isArray(response)
        ? response
        : response?.docs ??
          response?.videos ??
          response?.likedVideos ??
          [];

      const formattedVideos = likedVideos
        .map((item) => {
          const video = item.videos ?? item.video ?? item;
          const owner = video?.ownerDetails ?? video?.owner ?? {};

          if (!video?._id) return null;

          return {
            id: video._id,
            title: video.title,
            thumbnail: video.thumbnail,
            duration: video.duration ?? 0,
            channel: owner.username ?? owner.fullName ?? "Unknown",
            avatar: owner.avatar ?? "",
            views: `${video.views ?? 0} views`,
            uploaded: video.createdAt
              ? new Date(video.createdAt).toLocaleDateString()
              : "",
          };
        })
        .filter(Boolean);

      setVideos(formattedVideos);
    } catch (err) {
      setError(
        err.response?.data?.message ??
          "Unable to load your liked videos.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLikedVideos();
  }, [fetchLikedVideos]);

  const handleRemoveVideo = async (video) => {
    if (removingVideoId) return;

    setError("");
    setRemovingVideoId(video.id);

    const previousVideos = videos;

    setVideos((current) =>
      current.filter((item) => item.id !== video.id),
    );

    try {
      await toggleVideoLike(video.id);
    } catch (err) {
      setVideos(previousVideos);

      setError(
        err.response?.data?.message ??
          "Unable to remove this video from your liked videos.",
      );
    } finally {
      setRemovingVideoId(null);
    }
  };

  return {
    videos,
    loading,
    error,
    removingVideoId,
    fetchLikedVideos,
    handleRemoveVideo,
  };
}

export function useWatchLater() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingVideoId, setRemovingVideoId] = useState(null);

  const fetchWatchLaterVideos = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getWatchLaterVideos();

      const savedVideos = Array.isArray(response)
        ? response
        : (response?.docs ?? []);

      const formattedVideos = savedVideos
        .map((item) => {
          const video = item.videos ?? item.video ?? item;
          const owner = video?.ownerDetails ?? video?.owner ?? {};

          if (!video?._id) return null;

          return {
            id: video._id,
            title: video.title ?? "Untitled video",
            thumbnail: video.thumbnail ?? "",
            duration: video.duration ?? 0,
            channel: owner.username ?? owner.fullName ?? "Unknown",
            avatar:
              typeof owner.avatar === "string"
                ? owner.avatar.replace(/^http:\/\//i, "https://")
                : "",
            views: `${video.views ?? 0} views`,
            uploaded: video.createdAt ?? "",
          };
        })
        .filter(Boolean);

      setVideos(formattedVideos);
    } catch (err) {
      setError(
        err.response?.data?.message ??
          "Unable to load your Watch Later videos.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWatchLaterVideos();
  }, [fetchWatchLaterVideos]);

  const handleRemoveVideo = async (video) => {
    if (removingVideoId) return;

    setError("");
    setRemovingVideoId(video.id);

    const previousVideos = videos;

    setVideos((current) => current.filter((item) => item.id !== video.id));

    try {
      await removeFromWatchLater(video.id);
    } catch (err) {
      setVideos(previousVideos);

      setError(
        err.response?.data?.message ??
          "Unable to remove this video from Watch Later.",
      );
    } finally {
      setRemovingVideoId(null);
    }
  };

  return {
    videos,
    loading,
    error,
    removingVideoId,
    fetchWatchLaterVideos,
    handleRemoveVideo,
  };
}

export function useMyVideos() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMyVideos = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyVideos();

      const results = Array.isArray(response)
        ? response
        : (response?.docs ?? []);

      const formattedVideos = results
        .map((video) => {
          const owner = video.ownerDetails ?? video.owner ?? {};

          if (!video._id) return null;

          return {
            id: video._id,
            title: video.title ?? "Untitled video",
            thumbnail: video.thumbnail ?? "",
            duration: video.duration ?? 0,
            channel: owner.username ?? owner.fullName ?? "Unknown",
            avatar:
              typeof owner.avatar === "string"
                ? owner.avatar.replace(/^http:\/\//i, "https://")
                : "",
            views: video.views ?? 0,
            uploaded: video.createdAt ?? "",
          };
        })
        .filter(Boolean);

      setVideos(formattedVideos);
    } catch (err) {
      setError(
        err.response?.data?.message ??
          "Unable to load your videos. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyVideos();
  }, [fetchMyVideos]);

  return { videos, loading, error, fetchMyVideos };
}

export function useVideo(videoId) {
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getVideo(videoId);

        setVideo(data);
      } catch (error) {
        console.error("Failed to fetch video:", error);

        setError(error.response?.data?.message || "Unable to load this video.");
      } finally {
        setLoading(false);
      }
    };

    if (videoId) {
      fetchVideo();
    }
  }, [videoId]);

  return { video, loading, error };
}

export function useEditVideo(videoId) {
  const navigate = useNavigate();

  const [video, setVideo] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [thumbnail, setThumbnail] = useState(null);

  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        setLoading(true);
        setError("");

        const videoData = await getVideo(videoId);

        setVideo(videoData);

        setTitle(videoData.title || "");
        setDescription(videoData.description || "");
        setTags(videoData.tags?.join(", ") || "");
        setIsPublished(videoData.isPublished ?? false);
      } catch (error) {
        console.error("Failed to fetch video:", error);

        setError(
          error.response?.data?.message || "Failed to load video."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchVideo();
  }, [videoId]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }

    try {
      setIsSubmitting(true);

      // Update video details
      const response = await updateVideo({
        videoId,
        title: title.trim(),
        description: description.trim(),
        tags,
        thumbnail,
      });

      // Check whether visibility actually changed
      const currentPublishedStatus = video.isPublished ?? false;

      if (isPublished !== currentPublishedStatus) {
        await togglePublishStatus(videoId);
      }

      setMessage(response.message || "Video updated successfully.");

      setThumbnail(null);

      // Keep local video state in sync
      setVideo((previous) => ({
        ...previous,
        title: title.trim(),
        description: description.trim(),
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        isPublished,
        ...(thumbnail ? {} : { thumbnail: previous.thumbnail }),
      }));
    } catch (error) {
      console.error("Failed to update video:", error);

      setError(
        error.response?.data?.message || "Unable to update video."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (isDeleting || isSubmitting) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${video.title}"? This action cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setIsDeleting(true);
      setMessage("");
      setError("");

      const response = await deleteVideo(videoId);

      setMessage(response?.message || "Video deleted successfully.");

      // Give the success message a moment before navigating.
      setTimeout(() => {
        navigate("/channel");
      }, 500);
    } catch (error) {
      console.error("Failed to delete video:", error);

      setError(
        error.response?.data?.message || "Unable to delete video."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    video,
    title,
    setTitle,
    description,
    setDescription,
    tags,
    setTags,
    isPublished,
    setIsPublished,
    thumbnail,
    setThumbnail,
    loading,
    isSubmitting,
    isDeleting,
    message,
    error,
    handleSubmit,
    handleDelete,
  };
}
