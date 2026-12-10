import mongoose from "mongoose";
import { Comment } from "../models/comment.model.js";
import { Video } from "../models/video.model.js";
import { Notification } from "../models/notification.model.js";

const getCommentById = (commentId, userId) =>
  Comment.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(commentId),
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
              _id: 1,
              username: 1,
              avatar: 1,
              fullName: 1,
            },
          },
        ],
      },
    },

    {
      $unwind: "$ownerDetails",
    },

    {
      $lookup: {
        from: "likes",
        localField: "_id",
        foreignField: "comment",
        as: "likes",
      },
    },

    {
      $addFields: {
        likesCount: {
          $size: "$likes",
        },
        isLiked: userId ? { $in: [userId, "$likes.likedBy"] } : false,
      },
    },

    {
      $lookup: {
        from: "comments",
        localField: "_id",
        foreignField: "parentComment",
        as: "replies",
      },
    },

    {
      $addFields: {
        repliesCount: {
          $size: "$replies",
        },
      },
    },

    {
      $project: {
        content: 1,
        video: 1,
        owner: 1,
        isEdited: 1,
        parentComment: 1,
        createdAt: 1,
        updatedAt: 1,
        ownerDetails: 1,
        likesCount: 1,
        isLiked: 1,
        repliesCount: 1,
      },
    },
  ]);

const findVideoById = (videoId) => Video.findById(videoId);

const getVideoComments = (videoId, userId, sortType, page, limit) =>
  Comment.aggregatePaginate(
    Comment.aggregate([
      {
        $match: {
          video: new mongoose.Types.ObjectId(videoId),
          parentComment: null,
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
                _id: 1,
                username: 1,
                avatar: 1,
                fullName: 1,
              },
            },
          ],
        },
      },

      {
        $unwind: "$ownerDetails",
      },

      {
        $lookup: {
          from: "likes",
          localField: "_id",
          foreignField: "comment",
          as: "likes",
        },
      },

      {
        $addFields: {
          likesCount: {
            $size: "$likes",
          },
          isLiked: userId ? { $in: [userId, "$likes.likedBy"] } : false,
        },
      },

      {
        $lookup: {
          from: "comments",
          localField: "_id",
          foreignField: "parentComment",
          as: "replies",
        },
      },

      {
        $addFields: {
          repliesCount: {
            $size: "$replies",
          },
        },
      },

      {
        $project: {
          content: 1,
          video: 1,
          owner: 1,
          isEdited: 1,
          parentComment: 1,
          createdAt: 1,
          updatedAt: 1,
          ownerDetails: 1,
          likesCount: 1,
          isLiked: 1,
          repliesCount: 1,
        },
      },

      {
        $sort: {
          createdAt: sortType === "asc" ? 1 : -1,
        },
      },
    ]),
    {
      page: Number(page),
      limit: Number(limit),
    }
  );

const createComment = (comment) => Comment.create(comment);
const populateComment = (comment) => comment.populate("owner", "username avatar");
const createNotification = (notification) => Notification.create(notification);

const findOwnedComment = (commentId, userId) =>
  Comment.findOne({
    _id: commentId,
    owner: userId,
  });

const saveComment = (comment) => comment.save();

const getCommentWithReplies = (commentId) =>
  Comment.aggregate([
    {
      $match: {
        _id: commentId,
      },
    },
    {
      $graphLookup: {
        from: "comments",
        startWith: "$_id",
        connectFromField: "_id",
        connectToField: "parentComment",
        as: "replies",
      },
    },
  ]);

const deleteCommentsByIds = (commentIds) =>
  Comment.deleteMany({
    _id: {
      $in: commentIds,
    },
  });

const findCommentById = (commentId) => Comment.findById(commentId);
const populateReply = (reply) =>
  reply.populate("owner", "username avatar fullName");

const getReplies = (commentId, userId, sortType, page, limit) =>
  Comment.aggregatePaginate(
    Comment.aggregate([
      {
        $match: {
          parentComment: new mongoose.Types.ObjectId(commentId),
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
                _id: 1,
                username: 1,
                avatar: 1,
                fullName: 1,
              },
            },
          ],
        },
      },

      {
        $unwind: "$ownerDetails",
      },

      {
        $lookup: {
          from: "likes",
          localField: "_id",
          foreignField: "comment",
          as: "likes",
        },
      },

      {
        $addFields: {
          likesCount: {
            $size: "$likes",
          },
          isLiked: userId ? { $in: [userId, "$likes.likedBy"] } : false,
        },
      },

      {
        $sort: {
          createdAt: sortType === "asc" ? 1 : -1,
        },
      },
    ]),
    {
      page: Number(page),
      limit: Number(limit),
    }
  );

const commentExists = (commentId) =>
  Comment.exists({
    _id: commentId,
  });

const countReplies = (commentId) =>
  Comment.countDocuments({
    parentComment: commentId,
  });

export {
  getCommentById,
  findVideoById,
  getVideoComments,
  createComment,
  populateComment,
  createNotification,
  findOwnedComment,
  saveComment,
  getCommentWithReplies,
  deleteCommentsByIds,
  findCommentById,
  populateReply,
  getReplies,
  commentExists,
  countReplies,
};
