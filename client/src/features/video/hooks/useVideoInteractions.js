import { useEffect, useState } from "react";

import { useAuth } from "../../../app/providers/AuthProvider.jsx";
import {
  toggleVideoLike,
  addToWatchLater,
  removeFromWatchLater,
} from "../services/video.service.js";
import {
  getSubscriptionStatus,
  toggleSubscription,
} from "../../subscriptions/services/subscriptions.service.js";

export function useVideoLike(video) {
  const [liked, setLiked] = useState(video.isLiked || false);
  const [likesCount, setLikesCount] = useState(video.likesCount || 0);

  // Keep local state synchronized when a different video is loaded
  useEffect(() => {
    setLiked(video.isLiked || false);
    setLikesCount(video.likesCount || 0);
  }, [video._id, video.isLiked, video.likesCount]);

  const handleLike = async () => {
    const previousLiked = liked;

    // Optimistic UI update
    setLiked(!previousLiked);

    setLikesCount((prev) =>
      previousLiked ? prev - 1 : prev + 1
    );

    try {
      await toggleVideoLike(video._id);
    } catch (error) {
      // Revert UI if the request fails
      setLiked(previousLiked);

      setLikesCount((prev) =>
        previousLiked ? prev + 1 : prev - 1
      );

      console.error("Failed to toggle video like:", error);
    }
  };

  return { liked, likesCount, handleLike };
}

export function useVideoSubscription(channel) {
  const { user } = useAuth();

  const isOwner = user?._id === channel?._id;

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  useEffect(() => {
    const checkSubscriptionStatus = async () => {
      if (!channel?._id || isOwner) {
        setCheckingSubscription(false);
        return;
      }

      try {
        setCheckingSubscription(true);

        const response = await getSubscriptionStatus(channel._id);

        setIsSubscribed(response.data?.isSubscribed ?? false);
      } catch (error) {
        console.error("Failed to check subscription status:", error);

        setIsSubscribed(false);
      } finally {
        setCheckingSubscription(false);
      }
    };

    checkSubscriptionStatus();
  }, [channel?._id, isOwner]);

  const handleSubscribe = async () => {
    if (!channel?._id || loading || checkingSubscription || isOwner) {
      return;
    }

    try {
      setLoading(true);

      await toggleSubscription(channel._id);

      setIsSubscribed((previous) => !previous);
    } catch (error) {
      console.error("Failed to toggle subscription:", error);
    } finally {
      setLoading(false);
    }
  };

  return {
    isOwner,
    isSubscribed,
    loading,
    checkingSubscription,
    handleSubscribe,
  };
}

export function useWatchLater(video, isInWatchLater) {
  const [savedInWatchLater, setSavedInWatchLater] = useState(isInWatchLater);
  const [watchLaterLoading, setWatchLaterLoading] = useState(false);
  const [watchLaterError, setWatchLaterError] = useState("");

  useEffect(() => {
    setSavedInWatchLater(isInWatchLater);
  }, [isInWatchLater]);

  const handleToggleWatchLater = async () => {
    const videoId = video?.id || video?._id;

    if (watchLaterLoading || !videoId) return;

    setWatchLaterLoading(true);
    setWatchLaterError("");

    try {
      if (savedInWatchLater) {
        await removeFromWatchLater(videoId);
        setSavedInWatchLater(false);
      } else {
        await addToWatchLater(videoId);
        setSavedInWatchLater(true);
      }
    } catch (err) {
      setWatchLaterError(
        err.response?.data?.message ??
          "Unable to update Watch Later. Please try again.",
      );
    } finally {
      setWatchLaterLoading(false);
    }
  };

  return {
    savedInWatchLater,
    watchLaterLoading,
    watchLaterError,
    setWatchLaterError,
    handleToggleWatchLater,
  };
}
