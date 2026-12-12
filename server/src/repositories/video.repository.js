import mongoose from "mongoose";
import { Video } from "../models/video.model.js";
import { VideoView } from "../models/videoView.model.js";
import { SearchHistory } from "../models/searchHistory.model.js";
import { User } from "../models/user.model.js";

const createVideo = (video) => Video.create(video);
const deleteVideoById = (videoId) => Video.deleteOne({ _id: videoId });

const getAllVideos = (query, sortBy, sortType, userId, page, limit) => {
  const pipeline = [];

  // Search by title or description
  if (query?.trim()) {
    pipeline.push({
      $match: {
        $or: [
          { title: { $regex: query.trim(), $options: "i" } },
          { description: { $regex: query.trim(), $options: "i" } },
        ],
      },
    });
  }

  // Only publicly available videos
  pipeline.push({
    $match: {
      isPublished: true,
      processingStatus: "ready",
    },
  });

  // Optional owner filter
  if (userId) {
    pipeline.push({
      $match: {
        owner: new mongoose.Types.ObjectId(userId),
      },
    });
  }

  // Sort
  pipeline.push({
    $sort: {
      [sortBy]: sortType === "asc" ? 1 : -1,
    },
  });

  // Get owner details
  pipeline.push({
    $lookup: {
      from: "users",
      localField: "owner",
      foreignField: "_id",
      as: "ownerDetails",
      pipeline: [
        {
          $project: {
            username: 1,
            avatar: 1,
          },
        },
      ],
    },
  });

  pipeline.push({
    $unwind: "$ownerDetails",
  });

  return Video.aggregatePaginate(Video.aggregate(pipeline), {
    page: Number(page),
    limit: Number(limit),
  });
};

const getMyVideos = (userId, query, sortBy, sortType, page, limit) => {
  const pipeline = [];

  // Only videos belonging to the authenticated user
  pipeline.push({
    $match: {
      owner: new mongoose.Types.ObjectId(userId),
      isPublished: true,
      processingStatus: "ready",
    },
  });

  // Search by title or description
  if (query?.trim()) {
    pipeline.push({
      $match: {
        $or: [
          { title: { $regex: query.trim(), $options: "i" } },
          { description: { $regex: query.trim(), $options: "i" } },
        ],
      },
    });
  }

  pipeline.push({
    $sort: {
      [sortBy]: sortType === "asc" ? 1 : -1,
    },
  });

  pipeline.push({
    $lookup: {
      from: "users",
      localField: "owner",
      foreignField: "_id",
      as: "ownerDetails",
      pipeline: [
        {
          $project: {
            username: 1,
            avatar: 1,
          },
        },
      ],
    },
  });

  pipeline.push({
    $unwind: "$ownerDetails",
  });

  return Video.aggregatePaginate(Video.aggregate(pipeline), {
    page: Number(page),
    limit: Number(limit),
  });
};

const findUserByUsername = (username) =>
  User.findOne({
    username: username.toLowerCase(),
  }).select("_id");

const getVideosByUsername = (userId, query, sortBy, sortType, page, limit) => {
  const pipeline = [];
  /* * Search by title or description. */ if (query) {
    pipeline.push({
      $match: {
        $or: [
          { title: { $regex: query, $options: "i" } },
          { description: { $regex: query, $options: "i" } },
        ],
      },
    });
  }
  /* * Only return published and completely processed videos. */ pipeline.push({
    $match: { isPublished: true, processingStatus: "ready" },
  });
  /* * Filter videos by channel owner. */ pipeline.push({
    $match: { owner: userId },
  });
  /* * Sort videos. */ pipeline.push({
    $sort: { [sortBy]: sortType === "asc" ? 1 : -1 },
  });
  /* * Get owner details. */ pipeline.push({
    $lookup: {
      from: "users",
      localField: "owner",
      foreignField: "_id",
      as: "ownerDetails",
      pipeline: [{ $project: { username: 1, avatar: 1 } }],
    },
  });
  /* * Convert ownerDetails array into an object. */ pipeline.push({
    $unwind: "$ownerDetails",
  });

  return Video.aggregatePaginate(Video.aggregate(pipeline), {
    page: Number(page),
    limit: Number(limit),
  });
};

const findVideoById = (videoId) => Video.findById(videoId);

const addVideoToWatchHistory = (userId, videoObjectId) =>
  User.findByIdAndUpdate(userId, {
    $pull: {
      watchHistory: {
        video: videoObjectId,
      },
    },
  });

const moveVideoToWatchHistoryEnd = (userId, videoObjectId) =>
  User.findByIdAndUpdate(userId, {
    $push: {
      watchHistory: {
        video: videoObjectId,
        watchedAt: new Date(),
      },
    },
  });

const getVideoById = (videoObjectId, userId) =>
  Video.aggregate([
    {
      $match: {
        _id: videoObjectId,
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
      $lookup: {
        from: "subscription",
        localField: "owner",
        foreignField: "channel",
        as: "subscribers",
      },
    },

    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "owner",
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
      $addFields: {
        owner: {
          $first: "$owner",
        },

        likesCount: {
          $size: "$likes",
        },

        isLiked: userId ? { $in: [userId, "$likes.likedBy"] } : false,

        subscriberCount: {
          $size: "$subscribers",
        },

        isSubscribed: userId
          ? { $in: [userId, "$subscribers.subscriber"] }
          : false,
      },
    },

    {
      $project: {
        likes: 0,
        subscribers: 0,
      },
    },
  ]);

const findOwnedVideo = (videoId, userId) =>
  Video.findOne({
    _id: videoId,
    owner: userId,
  });

const saveVideo = (video) => video.save();
const deleteVideo = (video) => video.deleteOne();

const searchVideos = (query, page, limit) => {
  const pipeline = [
    {
      $match: {
        $text: {
          $search: query,
        },
        isPublished: true,
        processingStatus: "ready",
      },
    },

    {
      $addFields: {
        searchScore: {
          $meta: "textScore",
        },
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
        searchScore: -1,
      },
    },

    {
      $project: {
        searchScore: 0,
      },
    },
  ];

  return Video.aggregatePaginate(Video.aggregate(pipeline), {
    page: Number(page),
    limit: Number(limit),
  });
};

const saveSearchHistory = (userId, query) =>
  SearchHistory.findOneAndUpdate(
    {
      user: userId,
      query: query.toLowerCase(),
    },
    {
      $set: {
        searchedAt: new Date(),
      },
      $setOnInsert: {
        user: userId,
        query: query.toLowerCase(),
      },
    },
    {
      upsert: true,
    }
  );

const findVideoView = (videoObjectId, viewerKey, sessionId) =>
  VideoView.findOne({
    video: videoObjectId,
    viewerKey,
    sessionId,
  });

const createVideoView = (view) => VideoView.create(view);

const incrementVideoViews = (videoObjectId) =>
  Video.findByIdAndUpdate(
    videoObjectId,
    { $inc: { views: 1 } },
    { returnDocument: "after" }
  );


const getRandomVideoFeedRepository = async (
  pivot,
  phase,
  lastKey,
  limit
) => {
  const match = {
    isPublished: true,
    processingStatus: "ready",
  };

  if (phase === 0) {
    match.feedKey =
      lastKey === null
        ? { $gte: pivot }
        : { $gt: lastKey };
  } else {
    match.feedKey =
      lastKey === null
        ? { $lt: pivot }
        : { $gt: lastKey, $lt: pivot };
  }

  return Video.aggregate([
    { $match: match },
    { $sort: { feedKey: 1 } },
    { $limit: limit },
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
              avatar: 1,
            },
          },
        ],
      },
    },
    { $unwind: "$ownerDetails" },
    {
      $project: {
        __v: 0,
      },
    },
  ]);
};

export {
  createVideo,
  deleteVideoById,
  getAllVideos,
  getMyVideos,
  findUserByUsername,
  getVideosByUsername,
  findVideoById,
  addVideoToWatchHistory,
  moveVideoToWatchHistoryEnd,
  getVideoById,
  findOwnedVideo,
  saveVideo,
  deleteVideo,
  searchVideos,
  saveSearchHistory,
  findVideoView,
  createVideoView,
  incrementVideoViews,
  getRandomVideoFeedRepository,
};
