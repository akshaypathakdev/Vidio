import { useEffect, useState } from "react";

import {
  searchVideos,
  searchUsers,
  searchPlaylists,
} from "../services/search.service.js";

const EMPTY_PAGINATION = {
  docs: [],
  page: 1,
  totalPages: 0,
  totalDocs: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

const SEARCH_FUNCTIONS = {
  videos: searchVideos,
  users: searchUsers,
  playlists: searchPlaylists,
};

export function useSearchResults(query, type, page) {
  const [result, setResult] = useState(EMPTY_PAGINATION);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchResults() {
      if (!query || (type !== "videos" && query.length < 2)) {
        setResult(EMPTY_PAGINATION);
        setError("");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setResult(EMPTY_PAGINATION);

      try {
        const searchFunction = SEARCH_FUNCTIONS[type];
        const data = await searchFunction(query, page, 10);

        if (cancelled) return;

        setResult({
          ...EMPTY_PAGINATION,
          ...data,
          docs: Array.isArray(data?.docs) ? data.docs : [],
        });
      } catch (err) {
        if (cancelled) return;

        setResult(EMPTY_PAGINATION);
        setError(
          err.response?.data?.message ||
            "Something went wrong while searching.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchResults();

    return () => {
      cancelled = true;
    };
  }, [query, type, page]);

  return { result, loading, error };
}
