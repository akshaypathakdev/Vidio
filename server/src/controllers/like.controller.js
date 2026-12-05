import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  toggleVideoLike as toggleVideoLikeService,
  toggleCommentLike as toggleCommentLikeService,
  toggleTweetLike as toggleTweetLikeService,
  getLikedVideos as getLikedVideosService,
  getLikedTweets as getLikedTweetsService,
} from "../services/like.service.js";

const toggleVideoLike = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized Request!");
  }

  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  const { isLiked, likesCount } = await toggleVideoLikeService(
    videoId,
    req.user._id,
    req.user.username
  );

  return res.status(200).json(
    new APIResponse(
      200,
      {
        isLiked,
        likesCount,
      },
      isLiked ? "Video liked successfully" : "Video unliked successfully"
    )
  );
});

const toggleCommentLike = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized Request!");
  }

  const { commentId } = req.params;

  if (!commentId) {
    throw new APIError(400, "Comment id is required!");
  }

  if (!mongoose.isValidObjectId(commentId)) {
    throw new APIError(400, "Invalid comment id!");
  }

  const isLiked = await toggleCommentLikeService(
    commentId,
    req.user._id,
    req.user.username
  );

  if (!isLiked) {
    return res
      .status(200)
      .json(new APIResponse(200, null, "Comment unliked successfully"));
  } else {
    return res
      .status(201)
      .json(new APIResponse(201, null, "Comment liked successfully"));
  }
});

const toggleTweetLike = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;

  if (!req.user) {
    throw new APIError(401, "Unauthorized Request!");
  }

  if (!tweetId) {
    throw new APIError(400, "Tweet id is required!");
  }

  if (!mongoose.isValidObjectId(tweetId)) {
    throw new APIError(400, "Invalid tweet id!");
  }

  const isLiked = await toggleTweetLikeService(
    tweetId,
    req.user._id,
    req.user.username
  );

  if (!isLiked) {
    return res
      .status(200)
      .json(new APIResponse(200, null, "Tweet unliked successfully"));
  } else {
    return res
      .status(201)
      .json(new APIResponse(201, null, "Tweet liked successfully"));
  }
});

const getLikedVideos = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized Request!");
  }
  const { page = 1, limit = 10, sortType = "desc" } = req.query;
  const likedVideos = await getLikedVideosService(
    req.user._id,
    sortType,
    page,
    limit
  );
  return res
    .status(200)
    .json(
      new APIResponse(200, likedVideos, "Liked videos fetched successfully")
    );
});

const getLikedTweets = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized Request!");
  }
  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const likedTweets = await getLikedTweetsService(
    req.user._id,
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(200, likedTweets, "liked tweets fetched successfully")
    );
});

export {
  toggleVideoLike,
  toggleCommentLike,
  toggleTweetLike,
  getLikedVideos,
  getLikedTweets,
};
