import mongoose from "mongoose";
import { Like } from "../models/like.model.js";
import { Video } from "../models/video.model.js";
import { Comment } from "../models/comment.model.js";
import { Tweet } from "../models/tweet.model.js";
import { Notification } from "../models/notification.model.js";

const findVideoById = (videoId) => Video.findById(videoId);
const findCommentById = (commentId) => Comment.findById(commentId);
const findTweetById = (tweetId) => Tweet.findById(tweetId);

const findLike = (conditions) => Like.findOne(conditions);
const deleteLike = (like) => like.deleteOne();
const createLike = (like) => Like.create(like);
const createNotification = (notification) => Notification.create(notification);
const countVideoLikes = (videoId) =>
  Like.countDocuments({
    video: videoId,
  });

const getLikedVideos = (userId, sortType, page, limit) =>
  Like.aggregatePaginate(
    Like.aggregate([
      {
        $match: {
          likedBy: new mongoose.Types.ObjectId(userId),
          video: { $exists: true, $ne: null },
        },
      },
      {
        $lookup: {
          from: "videos",
          localField: "video",
          foreignField: "_id",
          as: "videos",
          pipeline: [
            {
              $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "ownerDetails",
              },
            },
            { $unwind: "$ownerDetails" },
            {
              $project: {
                _id: 1,
                title: 1,
                thumbnail: 1,
                duration: 1,
                views: 1,
                createdAt: 1,
                "ownerDetails.username": 1,
                "ownerDetails.avatar": 1,
                "ownerDetails.fullName": 1,
              },
            },
          ],
        },
      },
      { $unwind: "$videos" },
      { $sort: { createdAt: sortType === "asc" ? 1 : -1 } },
      { $project: { _id: 1, videos: 1 } },
    ]),
    { page: Number(page), limit: Number(limit) }
  );

const getLikedTweets = (userId, sortType, page, limit) =>
  Like.aggregatePaginate(
    Like.aggregate([
      {
        $match: {
          likedBy: new mongoose.Types.ObjectId(userId),
          tweet: {
            $exists: true,
          },
        },
      },

      {
        $lookup: {
          from: "tweets",
          localField: "tweet",
          foreignField: "_id",
          as: "tweets",
          pipeline: [
            {
              $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "ownerDetails",
              },
            },

            {
              $unwind: "$ownerDetails",
            },

            {
              $project: {
                content: 1,
                ownerDetails: {
                  username: 1,
                  avatar: 1,
                  fullName: 1,
                },
              },
            },
          ],
        },
      },

      {
        $unwind: "$tweets",
      },

      {
        $sort: {
          createdAt: sortType === "asc" ? 1 : -1,
        },
      },
      {
        $project: {
          _id: "$tweets._id",
          content: "$tweets.content",
          ownerDetails: "$tweets.ownerDetails",
        },
      },
    ]),

    {
      page: Number(page),
      limit: Number(limit),
    }
  );

export {
  findVideoById,
  findCommentById,
  findTweetById,
  findLike,
  deleteLike,
  createLike,
  createNotification,
  countVideoLikes,
  getLikedVideos,
  getLikedTweets,
};
