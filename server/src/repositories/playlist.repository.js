import mongoose from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { Video } from "../models/video.model.js";
import { User } from "../models/user.model.js";
import { PlaylistCollaborator } from "../models/playlistCollaborator.model.js";

const createPlaylist = (playlist) => Playlist.create(playlist);

const getPlaylistById = (playlistId, userId, sortType, skip, limitNumber) =>
  Playlist.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(playlistId),
        $or: [
          { isPublic: true },
          ...(userId
            ? [{ owner: new mongoose.Types.ObjectId(userId) }]
            : []),
        ],
      },
    },
    {
      $addFields: {
        totalVideos: { $size: "$videos" },
      },
    },
    {
      $lookup: {
        from: "videos",
        localField: "videos",
        foreignField: "_id",
        as: "videosDetails",
        pipeline: [
          {
            $lookup: {
              from: "users",
              localField: "owner",
              foreignField: "_id",
              as: "userDetails",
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
            $unwind: "$userDetails",
          },
          {
            $sort: {
              createdAt: sortType === "asc" ? 1 : -1,
            },
          },
          { $skip: skip },
          { $limit: limitNumber },
          {
            $project: {
              title: 1,
              thumbnail: 1,
              createdAt: 1,
              userDetails: 1,
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "ownerPlaylist",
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
        ownerPlaylist: { $first: "$ownerPlaylist" },
      },
    },
  ]);

const findUserById = (userId) => User.findById(userId);

const findAcceptedCollaborations = (userId) =>
  PlaylistCollaborator.find({
    user: userId,
    status: "accepted",
  })
    .select("playlist")
    .lean();

const getUserPlaylists = (
  userId,
  collaborativePlaylistIds,
  isProfileOwner,
  currentUserId,
  page,
  limit
) =>
  Playlist.aggregatePaginate(
    Playlist.aggregate([
      {
        $match: {
          $or: [
            {
              owner: new mongoose.Types.ObjectId(userId),
            },
            {
              _id: { $in: collaborativePlaylistIds },
            },
          ],

          // Other users can see only public playlists.
          ...(!isProfileOwner && {
            isPublic: true,
          }),
        },
      },

      {
        $sort: {
          createdAt: -1,
        },
      },

      // Get the ID of the first video in the playlist
      {
        $addFields: {
          firstVideoId: {
            $arrayElemAt: ["$videos", 0],
          },
        },
      },

      // Fetch the first video's thumbnail
      {
        $lookup: {
          from: "videos",
          let: {
            firstVideoId: "$firstVideoId",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: ["$_id", "$$firstVideoId"],
                },
              },
            },
            {
              $project: {
                _id: 0,
                thumbnail: 1,
              },
            },
          ],
          as: "firstVideoDetails",
        },
      },

      // Add the thumbnail directly to the playlist
      {
        $addFields: {
          thumbnail: {
            $ifNull: [
              {
                $arrayElemAt: ["$firstVideoDetails.thumbnail", 0],
              },
              null,
            ],
          },
        },
      },

      // Fetch video details for all videos in the playlist
      {
        $lookup: {
          from: "videos",
          localField: "videos",
          foreignField: "_id",
          as: "videosDetails",
          pipeline: [
            {
              $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "userDetails",
                pipeline: [
                  {
                    $project: {
                      username: 1,
                      avatar: 1,
                      fullName: 1,
                    },
                  },
                ],
              },
            },

            {
              $unwind: "$userDetails",
            },

            {
              $project: {
                title: 1,
                thumbnail: 1,
                description: 1,
                userDetails: 1,
              },
            },
          ],
        },
      },

      // Count the videos whose details were successfully retrieved
      {
        $addFields: {
          totalVideos: {
            $size: "$videosDetails",
          },

          isCollaborative: {
            $in: ["$_id", collaborativePlaylistIds],
          },

          isOwner: {
            $eq: ["$owner", { $literal: currentUserId }],
          },
        },
      },

      // Remove internal fields used by the aggregation
      {
        $project: {
          firstVideoId: 0,
          firstVideoDetails: 0,
        },
      },
    ]),
    {
      page: Number(page),
      limit: Number(limit),
    }
  );

const findChannelOwner = (username) =>
  User.findOne({
    username: username.toLowerCase(),
  }).select("_id username");

const findOwnedPlaylists = (channelOwnerId, isProfileOwner) =>
  Playlist.find({
    owner: channelOwnerId,
    ...(!isProfileOwner && { isPublic: true }),
  }).lean();

const findCollaborativePlaylists = (collaborativePlaylistIds, isProfileOwner) =>
  Playlist.find({
    _id: { $in: collaborativePlaylistIds },
    ...(!isProfileOwner && { isPublic: true }),
  }).lean();

const findMyOwnedPlaylists = (userId) =>
  Playlist.find({
    owner: userId,
  }).lean();

const findMyCollaborativePlaylists = (collaborativePlaylistIds) =>
  Playlist.find({
    _id: { $in: collaborativePlaylistIds },
  }).lean();

const searchPlaylists = (searchRegex, visibilityConditions, skip, limit) =>
  Playlist.aggregate([
    {
      $match: {
        $and: [
          {
            $or: [{ name: searchRegex }, { description: searchRegex }],
          },
          {
            $or: visibilityConditions,
          },
        ],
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
      $unwind: {
        path: "$ownerDetails",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $addFields: {
        videoCount: {
          $size: { $ifNull: ["$videos", []] },
        },
      },
    },
    {
      $sort: {
        name: 1,
        _id: 1,
      },
    },
    {
      $facet: {
        docs: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              name: 1,
              description: 1,
              owner: 1,
              ownerDetails: 1,
              isPublic: 1,
              videos: 1,
              videoCount: 1,
              createdAt: 1,
            },
          },
        ],
        metadata: [{ $count: "totalDocs" }],
      },
    },
  ]);

const findVideoById = (videoId) => Video.findById(videoId);
const savePlaylist = (playlist) => playlist.save();

const findOwnedPlaylist = (playlistId, userId) =>
  Playlist.findOne({
    _id: playlistId,
    owner: userId,
  });

const deletePlaylist = (playlist) => playlist.deleteOne();

const findCollaboratorByPlaylist = (playlistId) =>
  PlaylistCollaborator.findOne({
    playlist: playlistId,
  });

export {
  createPlaylist,
  getPlaylistById,
  findUserById,
  findAcceptedCollaborations,
  getUserPlaylists,
  findChannelOwner,
  findOwnedPlaylists,
  findCollaborativePlaylists,
  findMyOwnedPlaylists,
  findMyCollaborativePlaylists,
  searchPlaylists,
  findVideoById,
  savePlaylist,
  findOwnedPlaylist,
  deletePlaylist,
  findCollaboratorByPlaylist,
};
