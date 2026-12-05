import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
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

const getCommentById = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  if (!commentId) {
    throw new APIError(400, "Comment id is required!");
  }

  if (!mongoose.isValidObjectId(commentId)) {
    throw new APIError(400, "Invalid comment id!");
  }

  const userId = req.user?._id
    ? new mongoose.Types.ObjectId(req.user._id)
    : null;

  const [comment] = await getCommentByIdRepository(commentId, userId);

  if (!comment) {
    throw new APIError(404, "Comment not found!");
  }

  return res
    .status(200)
    .json(new APIResponse(200, comment, "Comment fetched successfully!"));
});

const getVideoComments = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found or access denied!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const userId = req.user?._id
    ? new mongoose.Types.ObjectId(req.user._id)
    : null;

  const comments = await getVideoCommentsRepository(
    videoId,
    userId,
    sortType,
    page,
    limit
  );

  // if (comments.docs.length === 0) {
  //   // comments.docs.length because aggregatePaginate() normally returns
  //   // a pagination object, not a plain array
  //   throw new APIError(404, "No comments found on this video");
  // }

  return res
    .status(200)
    .json(new APIResponse(200, comments, "Comments fetched successfully!"));
});

const addComment = asyncHandler(async (req, res) => {
  const { content } = req.body;

  if (!content?.trim()) {
    throw new APIError(400, "Content is required!");
  }

  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  const videoExists = await findVideoById(videoId);

  if (!videoExists) {
    throw new APIError(404, "Video not found");
  }

  const userId = req.user?._id;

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
    message: `${req.user.username} commented on your video`,
    resource: comment._id,
    videoId: videoExists._id,
  });

  const io = getSocketIO();

  io.to(`userId:${videoExists.owner}`).emit("notification", notification);

  return res
    .status(201)
    .json(
      new APIResponse(201, populatedComment, "Comment created successfully!")
    );
});

const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const { content } = req.body;

  if (!commentId) {
    throw new APIError(400, "Comment or reply id is required!");
  }

  if (!mongoose.isValidObjectId(commentId)) {
    throw new APIError(400, "Invalid comment or reply id!");
  }

  if (!content?.trim()) {
    throw new APIError(400, "Content is required!");
  }

  // Works for both top-level comments and replies
  const comment = await findOwnedComment(commentId, req.user._id);

  if (!comment) {
    throw new APIError(404, "Comment or reply not found or access denied!");
  }

  comment.content = content.trim();
  comment.isEdited = true;

  await saveComment(comment);

  return res
    .status(200)
    .json(
      new APIResponse(200, comment, "Comment or reply updated successfully!")
    );
});

const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  if (!commentId) {
    throw new APIError(400, "Comment id is required!");
  }

  if (!mongoose.isValidObjectId(commentId)) {
    throw new APIError(400, "Invalid comment id!");
  }

  const comment = await findOwnedComment(commentId, req.user._id);

  if (!comment) {
    throw new APIError(404, "Comment or reply not found or access denied!");
  }

  const [commentWithReplies] = await getCommentWithReplies(comment._id);

  const commentIdsToDelete = [
    comment._id,
    ...commentWithReplies.replies.map((reply) => reply._id), //returns an array of reply ids that is destructured
  ];

  await deleteCommentsByIds(commentIdsToDelete);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        null,
        "Comment and all its replies deleted successfully!"
      )
    );
});

const addReply = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const { commentId } = req.params;

  if (!content?.trim()) {
    throw new APIError(400, "Content is required!");
  }

  if (!commentId) {
    throw new APIError(400, "Comment id is required!");
  }

  if (!mongoose.isValidObjectId(commentId)) {
    throw new APIError(400, "Invalid comment id!");
  }

  // Find the comment/reply being replied to
  const parentComment = await findCommentById(commentId);

  if (!parentComment) {
    throw new APIError(404, "Comment not found!");
  }

  const userId = req.user?._id;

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
      message: `${req.user.username} replied to your comment`,
      resource: reply._id,
      videoId: parentComment.video, // Added video ID
    });

    const io = getSocketIO();

    io.to(`userId:${parentComment.owner.toString()}`).emit(
      "notification",
      notification
    );
  }

  return res
    .status(201)
    .json(new APIResponse(201, populatedReply, "Reply created successfully!"));
});

const getReplies = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  if (!commentId) {
    throw new APIError(400, "Comment id is required!");
  }

  if (!mongoose.isValidObjectId(commentId)) {
    throw new APIError(400, "Invalid comment id!");
  }

  // This can be either a top-level comment or a reply
  const parentComment = await findCommentById(commentId);

  if (!parentComment) {
    throw new APIError(404, "Comment not found!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const userId = req.user?._id
    ? new mongoose.Types.ObjectId(req.user._id)
    : null;

  const replies = await getRepliesRepository(
    commentId,
    userId,
    sortType,
    page,
    limit
  );

  if (replies.docs.length === 0) {
    throw new APIError(404, "No replies found!");
  }

  return res
    .status(200)
    .json(new APIResponse(200, replies, "Replies fetched successfully!"));
});

const getRepliesCount = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  if (!commentId) {
    throw new APIError(400, "Comment id is required!");
  }

  if (!mongoose.isValidObjectId(commentId)) {
    throw new APIError(400, "Invalid comment id!");
  }

  const doesCommentExist = await commentExists(commentId);

  if (!doesCommentExist) {
    throw new APIError(404, "Comment not found!");
  }

  const repliesCount = await countReplies(commentId);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        { repliesCount },
        "Replies count fetched successfully!"
      )
    );
});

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
