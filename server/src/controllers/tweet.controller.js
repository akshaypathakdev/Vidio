import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createTweet as createTweetService,
  getUserTweets as getUserTweetsService,
  updateTweet as updateTweetService,
  deleteTweetById as deleteTweetService,
} from "../services/tweet.service.js";

const createTweet = asyncHandler(async (req, res) => {
  let { content } = req.body;

  if (!content?.trim()) {
    throw new APIError(400, "Tweet is required");
  }

  const userId = req.user?._id;

  if (!userId) {
    throw new APIError(401, "Unauthorized Request!");
  }

  const tweet = await createTweetService(content, userId, req.user.username);

  return res
    .status(201)
    .json(new APIResponse(201, tweet, "Tweet created Successfully"));
});

const getUserTweets = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.isValidObjectId(userId)) {
    throw new APIError(400, "Invalid User ID");
  }

  const tweets = await getUserTweetsService(userId);

  return res
    .status(200)
    .json(new APIResponse(200, tweets, "Tweets fetched successfully"));
});

const updateTweet = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;

  if (!tweetId) {
    throw new APIError(400, "Tweet id is required!");
  }

  if (!mongoose.isValidObjectId(tweetId)) {
    throw new APIError(400, "Invalid tweet id!");
  }

  const { content } = req.body;

  const tweet = await updateTweetService(tweetId, req.user._id, content);

  return res
    .status(200)
    .json(new APIResponse(200, tweet, "Tweet updated successfully!"));
});

const deleteTweet = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;

  if (!tweetId) {
    throw new APIError(400, "Tweet id is required!");
  }

  if (!mongoose.isValidObjectId(tweetId)) {
    throw new APIError(400, "Invalid tweet id!");
  }

  await deleteTweetService(tweetId, req.user._id);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Tweet deleted successfully!"));
});

export { createTweet, getUserTweets, updateTweet, deleteTweet };
