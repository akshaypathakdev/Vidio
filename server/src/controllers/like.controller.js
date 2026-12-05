import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getSocketIO } from "../sockets/socket.manager.js";
import {
  findVideoById,
  findCommentById,
  findTweetById,
  findLike,
  deleteLike,
  createLike,
  createNotification,
  countVideoLikes,
  getLikedVideos as getLikedVideosRepository,
  getLikedTweets as getLikedTweetsRepository,
} from "../repositories/like.repository.js";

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

  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found!");
  }

  const alreadyLiked = await findLike({
    video: videoId,
    likedBy: req.user._id,
  });

  if (alreadyLiked) {
    await deleteLike(alreadyLiked);
  } else {
    const like = await createLike({
      video: videoId,
      likedBy: req.user._id,
    });

    if (video.owner.toString() !== req.user._id.toString()) {
      const notification = await createNotification({
        recipient: video.owner,
        sender: req.user._id,
        type: "video_like",
        message: `${req.user.username} liked your video`,
        resource: video._id,
      });

      const io = getSocketIO();

      io.to(`userId:${video.owner}`).emit("notification", notification);
    }
  }

  const likesCount = await countVideoLikes(videoId);

  const isLiked = !alreadyLiked;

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

  const comment = await findCommentById(commentId);

  if (!comment) {
    throw new APIError(404, "Comment not found!");
  }

  const alreadyLiked = await findLike({
    comment: commentId,
    likedBy: req.user._id,
  });

  if (alreadyLiked) {
    await deleteLike(alreadyLiked);
    return res
      .status(200)
      .json(new APIResponse(200, null, "Comment unliked successfully"));
  } else {
    const like = await createLike({
      comment: commentId,
      likedBy: req.user._id,
    });

    if (comment.owner.toString() !== req.user._id.toString()) {
      const notification = await createNotification({
        recipient: comment.owner,
        sender: req.user._id,
        type: "comment_like",
        message: `${req.user.username} liked your comment`,
        resource: comment._id,
        videoId: comment.video,
      });

      const io = getSocketIO();

      io.to(`userId:${comment.owner}`).emit("notification", notification);
    }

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

  const tweet = await findTweetById(tweetId);

  if (!tweet) {
    throw new APIError(404, "Tweet not found!");
  }

  const alreadyLiked = await findLike({
    tweet: tweetId,
    likedBy: req.user._id,
  });

  if (alreadyLiked) {
    await deleteLike(alreadyLiked);
    return res
      .status(200)
      .json(new APIResponse(200, null, "Tweet unliked successfully"));
  } else {
    const like = await createLike({
      tweet: tweetId,
      likedBy: req.user._id,
    });

    if (tweet.owner.toString() !== req.user._id.toString()) {
      const notification = await createNotification({
        recipient: tweet.owner,
        sender: req.user._id,
        type: "tweet_like",
        message: `${req.user.username} liked your tweet`,
        resource: tweet._id,
      });

      const io = getSocketIO();

      io.to(`userId:${tweet.owner}`).emit("notification", notification);
    }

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
  const likedVideos = await getLikedVideosRepository(
    req.user._id,
    sortType,
    page,
    limit
  );
  if (likedVideos.docs.length === 0) {
    throw new APIError(404, "No liked videos found");
  }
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

  const likedTweets = await getLikedTweetsRepository(
    req.user._id,
    sortType,
    page,
    limit
  );

  if (likedTweets.docs.length === 0) {
    throw new APIError(404, "No liked tweets found");
  }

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
