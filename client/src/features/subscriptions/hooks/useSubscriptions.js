import { useEffect, useState } from "react";

import { useAuth } from "../../../app/providers/AuthProvider.jsx";

import {
  getUserSubscriptions,
  getSubscribers,
  unsubscribeFromChannel,
} from "../services/subscriptions.service.js";

export function useSubscriptions() {
  const { user, loading: authLoading } = useAuth();

  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user?._id) {
      setChannels([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchSubscriptions = async () => {
      try {
        setLoading(true);
        setError("");

        const subscriptionData = await getUserSubscriptions(
          user._id,
          controller.signal,
        );

        setChannels(subscriptionData);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.error(
          "Failed to fetch subscriptions:",
          error,
        );

        setError(
          error.response?.data?.message ||
            "Failed to load your subscriptions.",
        );

        setChannels([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchSubscriptions();

    return () => controller.abort();
  }, [user?._id, authLoading]);

  return { channels, loading, error };
}

export function useSubscribers() {
  const { user, loading: authLoading } = useAuth();

  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user?._id) {
      setSubscribers([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchSubscribers = async () => {
      try {
        setLoading(true);
        setError("");

        const subscriberData = await getSubscribers(
          user._id,
          controller.signal,
        );

        setSubscribers(subscriberData);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.error("Failed to fetch subscribers:", error);

        setError(
          error.response?.data?.message || "Failed to load your subscribers.",
        );

        setSubscribers([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchSubscribers();

    return () => controller.abort();
  }, [user?._id, authLoading]);

  return { subscribers, loading, error };
}

export function useManageSubscriptions() {
  const { user } = useAuth();

  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unsubscribing, setUnsubscribing] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?._id) {
      setSubscriptions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchSubscriptions = async () => {
      try {
        setLoading(true);
        setError("");

        const subscriptionsData =
          await getUserSubscriptions(
            user._id,
            controller.signal,
          );

        setSubscriptions(subscriptionsData);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.error(
          "Failed to fetch subscriptions:",
          error,
        );

        setError(
          error.response?.data?.message ||
            "Failed to load your subscriptions.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchSubscriptions();

    return () => controller.abort();
  }, [user?._id]);

  const handleUnsubscribe = async (channelId) => {
    try {
      setUnsubscribing(channelId);
      setError("");

      await unsubscribeFromChannel(channelId);

      setSubscriptions((current) =>
        current.filter(
          (subscription) =>
            subscription.channel !== channelId,
        ),
      );
    } catch (error) {
      console.error(
        "Failed to unsubscribe:",
        error,
      );

      setError(
        error.response?.data?.message ||
          "Failed to unsubscribe from the channel.",
      );
    } finally {
      setUnsubscribing(null);
    }
  };

  return {
    subscriptions,
    loading,
    unsubscribing,
    error,
    handleUnsubscribe,
  };
}
