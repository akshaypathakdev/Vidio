import mongoose from "mongoose";
import { Video } from "../models/video.model.js";
import { WatchLater } from "../models/watchLater.model.js";

const findVideoById = (videoId) => Video.findById(videoId);

const findWatchLater = (videoId, userId) =>
  WatchLater.findOne({
    video: videoId,
    savedBy: userId,
  });

const createWatchLater = (videoId, userId) =>
  WatchLater.create({
    video: videoId,
    savedBy: userId,
  });

const deleteWatchLater = (watchLater) => watchLater.deleteOne();

const getWatchLaterVideos = (userId, sortType, page, limit) =>
  WatchLater.aggregatePaginate(
    WatchLater.aggregate([
      {
        $match: {
          savedBy: new mongoose.Types.ObjectId(userId),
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

            {
              $unwind: "$ownerDetails",
            },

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

      {
        $unwind: "$videos",
      },

      {
        $sort: {
          createdAt: sortType === "asc" ? 1 : -1,
        },
      },
      {
        $project: {
          // Final cleanup
          _id: 1,
          videos: 1,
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
  findWatchLater,
  createWatchLater,
  deleteWatchLater,
  getWatchLaterVideos,
};
