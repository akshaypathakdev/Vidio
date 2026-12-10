import mongoose from "mongoose";
import { PlaylistCollaborator } from "../models/playlistCollaborator.model.js";
import { Playlist } from "../models/playlist.model.js";
import { User } from "../models/user.model.js";
import { Notification } from "../models/notification.model.js";

const findPlaylist = (conditions) => Playlist.findOne(conditions);
const findUserById = (userId) => User.findById(userId);
const createInvitation = (invitation) =>
  PlaylistCollaborator.create(invitation);
const createNotification = (notification) => Notification.create(notification);
const findInvitation = (conditions) =>
  PlaylistCollaborator.findOne(conditions);
const saveInvitation = (invitation) => invitation.save();
const deleteInvitation = (invitation) => invitation.deleteOne();

const getInvitations = (match, sortType, page, limit, type) => {
  const pipeline = [
    {
      $match: match,
    },

    {
      $sort: {
        createdAt: sortType === "asc" ? 1 : -1,
      },
    },
  ];

  if (type === "received") {
    pipeline.push({
      $lookup: {
        from: "playlists",
        localField: "playlist",
        foreignField: "_id",
        as: "playlistDetails",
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
              name: 1,
              owner: 1,
              userDetails: 1,
            },
          },
        ],
      },
    });

    pipeline.push({
      $unwind: "$playlistDetails",
    });
  } else if (type === "sent") {
    pipeline.push({
      $lookup: {
        from: "playlists",
        localField: "playlist",
        foreignField: "_id",
        as: "playlistDetails",
        pipeline: [
          {
            $project: {
              name: 1,
            },
          },
        ],
      },
    });

    pipeline.push({
      $unwind: "$playlistDetails",
    });

    pipeline.push({
      $lookup: {
        from: "users",
        localField: "user",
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
    });

    pipeline.push({
      $unwind: "$userDetails",
    });
  } else if (type === "collaborators") {
    pipeline.push({
      $lookup: {
        from: "users",
        localField: "user",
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
    });

    pipeline.push({
      $unwind: "$userDetails",
    });
  }

  return PlaylistCollaborator.aggregatePaginate(
    PlaylistCollaborator.aggregate(pipeline),
    {
      page: Number(page),
      limit: Number(limit),
    }
  );
};

const getAllInvitations = (userId, status, sortType, page, limit) => {
  const match = {
    user: new mongoose.Types.ObjectId(userId),
  };

  if (status) {
    match.status = status;
  }

  return getInvitations(match, sortType, page, limit, "received");
};

const getAllSentInvitations = (userId, status, sortType, page, limit) => {
  const match = {
    invitedBy: new mongoose.Types.ObjectId(userId),
  };

  if (status) {
    match.status = status;
  }

  return getInvitations(match, sortType, page, limit, "sent");
};

const getAllCollaborators = (playlistId, sortType, page, limit) =>
  getInvitations(
    {
      playlist: new mongoose.Types.ObjectId(playlistId),
      status: "accepted",
    },
    sortType,
    page,
    limit,
    "collaborators"
  );

const findAcceptedCollaboration = (playlistId, userId) =>
  PlaylistCollaborator.findOne({
    playlist: playlistId,
    user: userId,
    status: "accepted",
  });

export {
  findPlaylist,
  findUserById,
  createInvitation,
  createNotification,
  findInvitation,
  saveInvitation,
  deleteInvitation,
  getAllInvitations,
  getAllSentInvitations,
  getAllCollaborators,
  findAcceptedCollaboration,
};
