import { useEffect, useMemo, useState } from "react";

import { useAuth } from "../../../app/providers/AuthProvider.jsx";

import {
  getWatchHistory,
  clearWatchHistory,
  removeFromWatchHistory,
} from "../services/history.service.js";

import { groupHistoryByDate } from "../utils/history.utils.js";

export function useWatchHistory() {
  const { user, loading: authLoading } = useAuth();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");

  //Fetch Watch History
  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user?._id) {
      setHistory([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError("");

        const historyData =
          await getWatchHistory(controller.signal);

        setHistory(historyData);
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }

        console.error(
          "Failed to fetch watch history:",
          err,
        );

        setError(
          err.response?.data?.message ||
            "Failed to load your watch history.",
        );

        setHistory([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchHistory();

    return () => controller.abort();
  }, [user, authLoading]);

  /*
   * Group history into:
   *
   * Today
   * Yesterday
   * Earlier
   */
  const groupedHistory = useMemo(
    () => groupHistoryByDate(history),
    [history],
  );

  // Clear complete watch history
  const handleClearHistory = async () => {
    if (clearing || history.length === 0) {
      return;
    }

    try {
      setClearing(true);
      setError("");

      await clearWatchHistory();

      setHistory([]);
    } catch (err) {
      console.error(
        "Failed to clear watch history:",
        err,
      );

      setError(
        err.response?.data?.message ||
          "Failed to clear your watch history.",
      );
    } finally {
      setClearing(false);
    }
  };

  //Remove a single video from history
  const handleRemoveVideo = async (videoId) => {
    try {
      await removeFromWatchHistory(videoId);

      setHistory((current) =>
        current.filter(
          (item) => item.video?._id !== videoId,
        ),
      );
    } catch (err) {
      console.error(
        "Failed to remove video from history:",
        err,
      );
    }
  };

  return {
    history,
    loading,
    clearing,
    error,
    groupedHistory,
    handleClearHistory,
    handleRemoveVideo,
  };
}
