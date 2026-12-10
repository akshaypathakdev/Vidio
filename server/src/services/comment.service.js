import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { getSocketIO } from "../sockets/socket.manager.js";
import {
  getCommentById as getCommentByIdRepository,
  findVideoById,
  getVideoComments as getVideoCommentsRepository,
  createComment as createCommentRepository,
  populateComment,
  createNotification,
  findOwnedComment,
  saveComment,
  getCommentWithReplies,
  deleteCommentsByIds,
  findCommentById,
  populateReply,
  getReplies as getRepliesRepository,
  commentExists,
  countReplies,
} from "../repositories/comment.repository.js";

const getCommentById = async (commentId, userId) => {
  const [comment] = await getCommentByIdRepository(
    commentId,
    userId ? new mongoose.Types.ObjectId(userId) : null
  );

  if (!comment) {
    throw new APIError(404, "Comment not found!");
  }

  return comment;
};

const getVideoComments = async (videoId, userId, page, limit, sortType) => {
  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found or access denied!");
  }

  const currentUserId = userId
    ? new mongoose.Types.ObjectId(userId)
    : null;

  const comments = await getVideoCommentsRepository(
    videoId,
    currentUserId,
    sortType,
    page,
    limit
  );

  // if (comments.docs.length === 0) {
  //   // comments.docs.length because aggregatePaginate() normally returns
  //   // a pagination object, not a plain array
  //   throw new APIError(404, "No comments found on this video");
  // }

  return comments;
};

const addComment = async (content, videoId, userId, username) => {
  const videoExists = await findVideoById(videoId);

  if (!videoExists) {
    throw new APIError(404, "Video not found");
  }

  if (!userId) {
    throw new APIError(400, "Unauthorized request!");
  }

  const comment = await createCommentRepository({
    content,
    video: videoId,
    owner: userId,
  });

  if (!comment) {
    throw new APIError(500, "Comment can't be created!");
  }

  const populatedComment = await populateComment(comment);

  const notification = await createNotification({
    recipient: videoExists.owner,
    sender: userId,
    type: "video_comment",
    message: `${username} commented on your video`,
    resource: comment._id,
    videoId: videoExists._id,
  });

  const io = getSocketIO();

  io.to(`userId:${videoExists.owner}`).emit("notification", notification);

  return populatedComment;
};

const updateComment = async (commentId, userId, content) => {
  // Works for both top-level comments and replies
  const comment = await findOwnedComment(commentId, userId);

  if (!comment) {
    throw new APIError(404, "Comment or reply not found or access denied!");
  }

  comment.content = content.trim();
  comment.isEdited = true;

  await saveComment(comment);

  return comment;
};

const deleteComment = async (commentId, userId) => {
  const comment = await findOwnedComment(commentId, userId);

  if (!comment) {
    throw new APIError(404, "Comment or reply not found or access denied!");
  }

  const [commentWithReplies] = await getCommentWithReplies(comment._id);

  const commentIdsToDelete = [
    comment._id,
    ...commentWithReplies.replies.map((reply) => reply._id), //returns an array of reply ids that is destructured
  ];

  await deleteCommentsByIds(commentIdsToDelete);
};

const addReply = async (content, commentId, userId, username) => {
  // Find the comment/reply being replied to
  const parentComment = await findCommentById(commentId);

  if (!parentComment) {
    throw new APIError(404, "Comment not found!");
  }

  if (!userId) {
    throw new APIError(401, "Unauthorized request!");
  }

  // A reply is simply another Comment with a parentComment
  const reply = await createCommentRepository({
    content: content.trim(),
    video: parentComment.video,
    owner: userId,
    parentComment: parentComment._id,
  });

  if (!reply) {
    throw new APIError(500, "Reply can't be created!");
  }

  const populatedReply = await populateReply(reply);

  // Don't send a notification when replying to yourself
  if (parentComment.owner.toString() !== userId.toString()) {
    const notification = await createNotification({
      recipient: parentComment.owner,
      sender: userId,
      type: "comment_reply",
      message: `${username} replied to your comment`,
      resource: reply._id,
      videoId: parentComment.video, // Added video ID
    });

    const io = getSocketIO();

    io.to(`userId:${parentComment.owner.toString()}`).emit(
      "notification",
      notification
    );
  }

  return populatedReply;
};

const getReplies = async (commentId, userId, page, limit, sortType) => {
  // This can be either a top-level comment or a reply
  const parentComment = await findCommentById(commentId);

  if (!parentComment) {
    throw new APIError(404, "Comment not found!");
  }

  const currentUserId = userId
    ? new mongoose.Types.ObjectId(userId)
    : null;

  const replies = await getRepliesRepository(
    commentId,
    currentUserId,
    sortType,
    page,
    limit
  );

  if (replies.docs.length === 0) {
    throw new APIError(404, "No replies found!");
  }

  return replies;
};

const getRepliesCount = async (commentId) => {
  const doesCommentExist = await commentExists(commentId);

  if (!doesCommentExist) {
    throw new APIError(404, "Comment not found!");
  }

  return countReplies(commentId);
};

export {
  getCommentById,
  getVideoComments,
  addComment,
  updateComment,
  deleteComment,
  addReply,
  getReplies,
  getRepliesCount,
};
