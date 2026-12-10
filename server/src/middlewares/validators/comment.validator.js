import mongoose from "mongoose";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { APIError } from "../../utils/APIError.js";

const validateCommentId = asyncHandler(async (req, res, next) => {
  const { commentId } = req.params;

  if (!commentId) {
    throw new APIError(400, "Comment id is required!");
  }

  if (!mongoose.isValidObjectId(commentId)) {
    throw new APIError(400, "Invalid comment id!");
  }

  next();
});

const validateCommentOrReplyId = asyncHandler(async (req, res, next) => {
  const { commentId } = req.params;

  if (!commentId) {
    throw new APIError(400, "Comment or reply id is required!");
  }

  if (!mongoose.isValidObjectId(commentId)) {
    throw new APIError(400, "Invalid comment or reply id!");
  }

  next();
});

const validateVideoId = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  next();
});

const validateContent = asyncHandler(async (req, res, next) => {
  const { content } = req.body;

  if (!content?.trim()) {
    throw new APIError(400, "Content is required!");
  }

  next();
});

export {
  validateCommentId,
  validateCommentOrReplyId,
  validateVideoId,
  validateContent,
};
