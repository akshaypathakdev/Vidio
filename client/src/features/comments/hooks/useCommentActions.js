import { useState } from "react";

import {
  addReply,
  deleteComment,
  getReplies,
  updateComment,
  toggleCommentLike,
} from "../services/comment.service.js";

export function useCommentActions(comment, onDeleted, onUpdated) {
  const [collapsed, setCollapsed] = useState(true);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");

  const [replies, setReplies] = useState(comment.replies || []);
  const [repliesLoaded, setRepliesLoaded] = useState(
    Array.isArray(comment.replies),
  );

  const [loadingReplies, setLoadingReplies] = useState(false);
  const [submittingReply, setSubmittingReply] = useState(false);

  const [liked, setLiked] = useState(comment.isLiked || false);
  const [likesCount, setLikesCount] = useState(comment.likesCount || 0);

  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content || "");
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleting, setDeleting] = useState(false);

  const handleLoadReplies = async () => {
    if (loadingReplies || deleting) return;

    if (repliesLoaded) {
      setCollapsed((prev) => !prev);
      return;
    }

    try {
      setLoadingReplies(true);

      const data = await getReplies(comment._id, {
        page: 1,
        limit: 10,
        sortType: "desc",
      });

      setReplies(data.docs || []);
      setRepliesLoaded(true);
      setCollapsed(false);
    } catch (error) {
      console.error("Failed to load replies:", error);
    } finally {
      setLoadingReplies(false);
    }
  };

  const handleReply = async () => {
    if (!replyText.trim() || submittingReply || deleting) return;

    try {
      setSubmittingReply(true);

      const newReply = await addReply(comment._id, replyText.trim());

      setReplies((prev) => [newReply, ...prev]);
      setRepliesLoaded(true);
      setCollapsed(false);

      setReplyText("");
      setReplyOpen(false);
    } catch (error) {
      console.error("Failed to add reply:", error);
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleEdit = async (isOwner) => {
    if (!isOwner || !editText.trim() || savingEdit || deleting) return;

    try {
      setSavingEdit(true);

      const updatedComment = await updateComment(comment._id, editText.trim());

      setEditText(updatedComment.content);
      setEditing(false);

      onUpdated?.(updatedComment);
    } catch (error) {
      console.error("Failed to update comment:", error);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (isOwner) => {
    if (!isOwner || deleting || savingEdit) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this comment?",
    );

    if (!confirmed) return;

    try {
      setDeleting(true);

      await deleteComment(comment._id);

      onDeleted?.(comment._id);
    } catch (error) {
      console.error("Failed to delete comment:", error);
      setDeleting(false);
    }
  };

  const handleLike = async () => {
    const previousLiked = liked;
    const previousCount = likesCount;

    setLiked(!previousLiked);
    setLikesCount(Math.max(0, previousCount + (previousLiked ? -1 : 1)));

    try {
      await toggleCommentLike(comment._id);
    } catch (error) {
      setLiked(previousLiked);
      setLikesCount(previousCount);
      console.error("Failed to toggle comment like:", error);
    }
  };

  return {
    collapsed,
    setCollapsed,
    replyOpen,
    setReplyOpen,
    replyText,
    setReplyText,
    replies,
    setReplies,
    repliesLoaded,
    loadingReplies,
    submittingReply,
    liked,
    likesCount,
    editing,
    setEditing,
    editText,
    setEditText,
    savingEdit,
    deleting,
    handleLoadReplies,
    handleReply,
    handleEdit,
    handleDelete,
    handleLike,
  };
}
