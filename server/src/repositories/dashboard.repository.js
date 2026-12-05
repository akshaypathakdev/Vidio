import mongoose from "mongoose";
import { Video } from "../models/video.model.js";
import { Subscription } from "../models/subscription.model.js";
import { Like } from "../models/like.model.js";

// Reusable function to calculate channel statistics
const calculateChannelStats = async (userId) => {
  const channelId = new mongoose.Types.ObjectId(userId);

  const [totalSubscribers, videoAggregate, likeAggregate] = await Promise.all([
    Subscription.countDocuments({
      channel: channelId,
    }),

    Video.aggregate([
      {
        $match: {
          owner: channelId,
        },
      },
      {
        $group: {
          _id: null,
          totalVideos: { $sum: 1 },
          totalViews: { $sum: "$views" },
        },
      },
    ]),

    Like.aggregate([
      {
        $lookup: {
          from: "videos",
          localField: "video",
          foreignField: "_id",
          as: "videoInfo",
        },
      },
      {
        $unwind: "$videoInfo",
      },
      {
        $match: {
          "videoInfo.owner": channelId,
        },
      },
      {
        $group: {
          _id: null,
          totalLikes: { $sum: 1 },
        },
      },
    ]),
  ]);

  return {
    subscribers: totalSubscribers || 0,
    totalVideos: videoAggregate[0]?.totalVideos || 0,
    totalViews: videoAggregate[0]?.totalViews || 0,
    totalLikes: likeAggregate[0]?.totalLikes || 0,
  };
};

const getChannelVideos = (userId, sortType, page, limit) =>
  Video.aggregatePaginate(
    Video.aggregate([
      {
        $match: {
          owner: new mongoose.Types.ObjectId(userId),
        },
      },
      {
        $sort: {
          createdAt: sortType === "asc" ? 1 : -1,
        },
      },
      {
        $lookup: {
          from: "likes",
          localField: "_id",
          foreignField: "video",
          as: "likes",
        },
      },
      {
        $addFields: {
          likesCount: {
            $size: "$likes",
          },
        },
      },
      {
        $project: {
          likes: 0,
        },
      },
    ]),
    {
      page: Number(page),
      limit: Number(limit),
    }
  );

export { calculateChannelStats, getChannelVideos };
