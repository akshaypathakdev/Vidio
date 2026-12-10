import { asyncHandler } from "../utils/asyncHandler.js";
import { APIResponse } from "../utils/APIResponse.js";
import {
  getCommentById as getCommentByIdService,
  getVideoComments as getVideoCommentsService,
  addComment as addCommentService,
  updateComment as updateCommentService,
  deleteComment as deleteCommentService,
  addReply as addReplyService,
  getReplies as getRepliesService,
  getRepliesCount as getRepliesCountService,
} from "../services/comment.service.js";

const getCommentById = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  const comment = await getCommentByIdService(commentId, req.user?._id);

  return res
    .status(200)
    .json(new APIResponse(200, comment, "Comment fetched successfully!"));
});

const getVideoComments = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const comments = await getVideoCommentsService(
    videoId,
    req.user?._id,
    page,
    limit,
    sortType
  );

  return res
    .status(200)
    .json(new APIResponse(200, comments, "Comments fetched successfully!"));
});

const addComment = asyncHandler(async (req, res) => {
  const { content } = req.body;

  const { videoId } = req.params;

  const userId = req.user?._id;

  const populatedComment = await addCommentService(
    content,
    videoId,
    userId,
    req.user?.username
  );

  return res
    .status(201)
    .json(
      new APIResponse(201, populatedComment, "Comment created successfully!")
    );
});

const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const { content } = req.body;

  const comment = await updateCommentService(
    commentId,
    req.user._id,
    content
  );

  return res
    .status(200)
    .json(
      new APIResponse(200, comment, "Comment or reply updated successfully!")
    );
});

const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  await deleteCommentService(commentId, req.user._id);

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

  const userId = req.user?._id;

  const populatedReply = await addReplyService(
    content,
    commentId,
    userId,
    req.user?.username
  );

  return res
    .status(201)
    .json(new APIResponse(201, populatedReply, "Reply created successfully!"));
});

const getReplies = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const replies = await getRepliesService(
    commentId,
    req.user?._id,
    page,
    limit,
    sortType
  );

  return res
    .status(200)
    .json(new APIResponse(200, replies, "Replies fetched successfully!"));
});

const getRepliesCount = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  const repliesCount = await getRepliesCountService(commentId);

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
