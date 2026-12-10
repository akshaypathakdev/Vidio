import mongoose from "mongoose";
import { Tweet } from "../models/tweet.model.js";
import { Notification } from "../models/notification.model.js";
import { Subscription } from "../models/subscription.model.js";

const createTweet = (content, userId) =>
  Tweet.create({
    content,
    owner: userId,
  });

const getTweetSubscribers = (userId) =>
  Subscription.find({
    channel: userId,
  }).select("subscriber");

const createNotifications = (notifications) =>
  Notification.insertMany(notifications);

const getUserTweets = (userId) =>
  Tweet.aggregate([
    {
      $match: {
        owner: new mongoose.Types.ObjectId(userId),
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "ownerDetails",
        pipeline: [
          {
            $project: {
              username: 1,
              fullName: 1,
              avatar: 1,
            },
          },
        ],
      },
    },
    {
      $unwind: "$ownerDetails",
    },
    {
      $sort: {
        createdAt: -1,
      },
    },
  ]);

const findOwnedTweet = (tweetId, userId) =>
  Tweet.findOne({
    _id: tweetId,
    owner: userId,
  });

const saveTweet = (tweet) => tweet.save();
const deleteTweet = (tweet) => tweet.deleteOne();

export {
  createTweet,
  getTweetSubscribers,
  createNotifications,
  getUserTweets,
  findOwnedTweet,
  saveTweet,
  deleteTweet,
};
