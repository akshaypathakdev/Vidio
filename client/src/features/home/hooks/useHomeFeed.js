import { useCallback, useEffect, useRef, useState } from "react";

import { getRandomVideoFeed } from "../services/home.service.js";

export function useHomeFeed() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [loadMoreError, setLoadMoreError] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  const pageRef = useRef(1);
  const seedRef = useRef(Math.floor(Math.random() * 2147483646) + 1);
  const observerRef = useRef(null);
  const loadMoreRef = useRef(null);
  const loadingMoreRef = useRef(false);
  const cursorRef = useRef(null);

  // Load the initial feed or refresh it
  const fetchFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
    setVideos([]);
    setHasMore(true);

    loadingMoreRef.current = false;
    cursorRef.current = null;

    seedRef.current = Math.floor(Math.random() * 2147483646) + 1;

    try {
      const result = await getRandomVideoFeed({
        limit: 20,
        seed: seedRef.current,
      });

      setVideos(result.videos);
      setHasMore(result.pagination.hasMore);

      cursorRef.current = result.pagination.nextCursor;
    } catch (error) {
      setError("Failed to load videos.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch the next batch and append it
  const fetchNextPage = useCallback(async () => {
    if (loading || loadingMoreRef.current || !hasMore || !cursorRef.current)
      return;

    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const result = await getRandomVideoFeed({
        limit: 20,
        seed: seedRef.current,
        cursor: cursorRef.current,
      });

      setVideos((prev) => [...prev, ...result.videos]);

      setHasMore(result.pagination.hasMore);

      cursorRef.current = result.pagination.nextCursor;
    } catch (error) {
      setLoadMoreError("Failed to load more videos.");
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [loading, hasMore]);

  // Initial fetch
  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  // Observe the element at the bottom of the feed
  useEffect(() => {
    const target = loadMoreRef.current;

    if (!target || loading || !hasMore) return;

    observerRef.current?.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextPage();
        }
      },
      {
        root: null,
        rootMargin: "400px",
        threshold: 0,
      },
    );

    observerRef.current.observe(target);

    return () => observerRef.current?.disconnect();
  }, [loading, hasMore, fetchNextPage]);

  return {
    videos,
    loading,
    loadingMore,
    error,
    loadMoreError,
    hasMore,
    loadMoreRef,
    fetchFeed,
    fetchNextPage,
  };
}
