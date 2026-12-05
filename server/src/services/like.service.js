import { APIError } from "../utils/APIError.js";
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

const toggleVideoLike = async (videoId, userId, username) => {
  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found!");
  }

  const alreadyLiked = await findLike({
    video: videoId,
    likedBy: userId,
  });

  if (alreadyLiked) {
    await deleteLike(alreadyLiked);
  } else {
    const like = await createLike({
      video: videoId,
      likedBy: userId,
    });

    if (video.owner.toString() !== userId.toString()) {
      const notification = await createNotification({
        recipient: video.owner,
        sender: userId,
        type: "video_like",
        message: `${username} liked your video`,
        resource: video._id,
      });

      const io = getSocketIO();

      io.to(`userId:${video.owner}`).emit("notification", notification);
    }
  }

  const likesCount = await countVideoLikes(videoId);

  const isLiked = !alreadyLiked;

  return {
    isLiked,
    likesCount,
  };
};

const toggleCommentLike = async (commentId, userId, username) => {
  const comment = await findCommentById(commentId);

  if (!comment) {
    throw new APIError(404, "Comment not found!");
  }

  const alreadyLiked = await findLike({
    comment: commentId,
    likedBy: userId,
  });

  if (alreadyLiked) {
    await deleteLike(alreadyLiked);
    return false;
  } else {
    const like = await createLike({
      comment: commentId,
      likedBy: userId,
    });

    if (comment.owner.toString() !== userId.toString()) {
      const notification = await createNotification({
        recipient: comment.owner,
        sender: userId,
        type: "comment_like",
        message: `${username} liked your comment`,
        resource: comment._id,
        videoId: comment.video,
      });

      const io = getSocketIO();

      io.to(`userId:${comment.owner}`).emit("notification", notification);
    }

    return true;
  }
};

const toggleTweetLike = async (tweetId, userId, username) => {
  const tweet = await findTweetById(tweetId);

  if (!tweet) {
    throw new APIError(404, "Tweet not found!");
  }

  const alreadyLiked = await findLike({
    tweet: tweetId,
    likedBy: userId,
  });

  if (alreadyLiked) {
    await deleteLike(alreadyLiked);
    return false;
  } else {
    const like = await createLike({
      tweet: tweetId,
      likedBy: userId,
    });

    if (tweet.owner.toString() !== userId.toString()) {
      const notification = await createNotification({
        recipient: tweet.owner,
        sender: userId,
        type: "tweet_like",
        message: `${username} liked your tweet`,
        resource: tweet._id,
      });

      const io = getSocketIO();

      io.to(`userId:${tweet.owner}`).emit("notification", notification);
    }

    return true;
  }
};

const getLikedVideos = async (userId, sortType, page, limit) => {
  const likedVideos = await getLikedVideosRepository(
    userId,
    sortType,
    page,
    limit
  );

  if (likedVideos.docs.length === 0) {
    throw new APIError(404, "No liked videos found");
  }

  return likedVideos;
};

const getLikedTweets = async (userId, sortType, page, limit) => {
  const likedTweets = await getLikedTweetsRepository(
    userId,
    sortType,
    page,
    limit
  );

  if (likedTweets.docs.length === 0) {
    throw new APIError(404, "No liked tweets found");
  }

  return likedTweets;
};

export {
  toggleVideoLike,
  toggleCommentLike,
  toggleTweetLike,
  getLikedVideos,
  getLikedTweets,
};
