import { useEffect, useState } from "react";

import { addComment, getVideoComments } from "../services/comment.service.js";

export function useComments(videoId) {
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sortType, setSortType] = useState("desc");
  const [error, setError] = useState("");

  const fetchComments = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getVideoComments(videoId, {
        page: 1,
        limit: 10,
        sortType,
      });

      setComments(data.docs || []);
    } catch (error) {
      // Backend currently returns 404 when there are no comments.
      if (error.response?.status === 404) {
        setComments([]);
        return;
      }

      console.error("Failed to fetch comments:", error);

      setError("Failed to load comments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!videoId) return;

    fetchComments();
  }, [videoId, sortType]);

  const handleSubmit = async () => {
    if (!commentText.trim() || submitting) return;

    try {
      setSubmitting(true);

      const newComment = await addComment(videoId, commentText.trim());

      setComments((prev) => [newComment, ...prev]);

      setCommentText("");
    } catch (error) {
      console.error("Failed to add comment:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCommentDeleted = (commentId) => {
    setComments((prev) => prev.filter((comment) => comment._id !== commentId));
  };

  const handleCommentUpdated = (updatedComment) => {
    setComments((prev) =>
      prev.map((comment) =>
        comment._id === updatedComment._id
          ? {
              ...comment,
              ...updatedComment,
            }
          : comment,
      ),
    );
  };

  return {
    comments,
    commentText,
    setCommentText,
    loading,
    submitting,
    sortType,
    setSortType,
    error,
    handleSubmit,
    handleCommentDeleted,
    handleCommentUpdated,
  };
}
