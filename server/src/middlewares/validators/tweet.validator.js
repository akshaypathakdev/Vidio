import mongoose from "mongoose";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { APIError } from "../../utils/APIError.js";

const validateCreateTweet = asyncHandler(async (req, res, next) => {
  const { content } = req.body;

  if (!content?.trim()) {
    throw new APIError(400, "Tweet is required");
  }

  next();
});

const validateUserId = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  if (!mongoose.isValidObjectId(userId)) {
    throw new APIError(400, "Invalid User ID");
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

export { validateCreateTweet, validateUserId, validateTweetId };
