import mongoose from "mongoose";
import { User } from "../models/user.model.js";

const findUser = (conditions) => User.findOne(conditions);
const createUser = (user) => User.create(user);
const findUserById = (userId) => User.findById(userId);

const findUserWithoutSecrets = (userId) =>
  User.findById(userId).select("-password -refreshToken");

const clearRefreshToken = (userId) =>
  User.findByIdAndUpdate(
    userId,
    {
      $unset: {
        refreshToken: 1,
      },
    },
    { returnDocument: "after" }
  );

const saveUser = (user, options) => user.save(options);

const searchUsers = (searchRegex, userId, page, limit) => {
  const pipeline = [
    {
      $match: {
        ...(userId && {
          _id: { $ne: new mongoose.Types.ObjectId(userId) },
        }),
        $or: [{ username: searchRegex }, { fullName: searchRegex }],
      },
    },
    {
      $sort: {
        username: 1,
        _id: 1,
      },
    },
    {
      $project: {
        username: 1,
        fullName: 1,
        avatar: 1,
      },
    },
  ];

  return User.aggregatePaginate(User.aggregate(pipeline), {
    page,
    limit,
  });
};

const updateUserAbout = (userId, about) =>
  User.findByIdAndUpdate(
    userId,
    {
      $set: {
        about,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  ).select("-password -refreshToken");

const updateUserDetails = (userId, updateFields) =>
  User.findByIdAndUpdate(
    userId,
    {
      $set: updateFields,
    },

    { returnDocument: "after" }
  ).select("-password -refreshToken");

const updateUserFiles = (userId, updateFields) =>
  User.findByIdAndUpdate(
    userId,
    { $set: updateFields },
    { returnDocument: "before" }
  ).select("avatar coverImage");

const getUserChannelProfile = (username, userId) =>
  User.aggregate([
    {
      $match: {
        username: username?.toLowerCase(),
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        localField: "_id",
        foreignField: "channel",
        as: "subscribers",
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        localField: "_id",
        foreignField: "subscriber",
        as: "subscribedTo",
      },
    },
    {
      $addFields: {
        subscribersCount: {
          $size: "$subscribers",
        },
        channelsSubscribedToCount: {
          $size: "$subscribedTo",
        },
        isSubscribed: userId
          ? {
              $in: [
                new mongoose.Types.ObjectId(userId),
                "$subscribers.subscriber",
              ],
            }
          : false,
      },
    },
    {
      $project: {
        fullName: 1,
        username: 1,
        subscribersCount: 1,
        channelsSubscribedToCount: 1,
        isSubscribed: 1,
        avatar: 1,
        coverImage: 1,
        email: 1,
      },
    },
  ]);

const getWatchHistory = (userId) =>
  User.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(userId),
      },
    },

    {
      $unwind: "$watchHistory",
    },

    {
      $lookup: {
        from: "videos",
        localField: "watchHistory.video",
        foreignField: "_id",
        as: "videoDetails",
        pipeline: [
          {
            $lookup: {
              from: "users",
              localField: "owner",
              foreignField: "_id",
              as: "owner",
              pipeline: [
                {
                  $project: {
                    fullName: 1,
                    username: 1,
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
            },
          },
        ],
      },
    },

    {
      $unwind: "$videoDetails",
    },

    {
      $project: {
        _id: 0,
        video: "$videoDetails",
        watchedAt: "$watchHistory.watchedAt",
      },
    },
  ]);

const clearWatchHistory = (userId) =>
  User.findByIdAndUpdate(
    userId,
    {
      $set: {
        watchHistory: [],
      },
    },
    {
      new: true,
    }
  );

const removeVideoFromWatchHistory = (userId, videoId) =>
  User.findByIdAndUpdate(
    userId,
    {
      $pull: {
        watchHistory: {
          video: videoId,
        },
      },
    },
    {
      new: true,
    }
  );

export {
  findUser,
  createUser,
  findUserById,
  findUserWithoutSecrets,
  clearRefreshToken,
  saveUser,
  searchUsers,
  updateUserAbout,
  updateUserDetails,
  updateUserFiles,
  getUserChannelProfile,
  getWatchHistory,
  clearWatchHistory,
  removeVideoFromWatchHistory,
};
