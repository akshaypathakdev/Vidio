import mongoose from "mongoose";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { APIError } from "../../utils/APIError.js";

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

const validateTweetId = asyncHandler(async (req, res, next) => {
  const { tweetId } = req.params;

  if (!tweetId) {
    throw new APIError(400, "Tweet id is required!");
  }

  if (!mongoose.isValidObjectId(tweetId)) {
    throw new APIError(400, "Invalid tweet id!");
  }

  next();
});

export { validateVideoId, validateCommentId, validateTweetId };
