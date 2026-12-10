import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { Subscription } from "../models/subscription.model.js";
import { Notification } from "../models/notification.model.js";

const findUserById = (userId) => User.findById(userId);
const findUserIdById = (userId) => User.findById(userId).select("_id");

const findSubscription = (channelId, subscriberId) =>
  Subscription.findOne({
    channel: channelId,
    subscriber: subscriberId,
  });

const deleteSubscription = (subscription) => subscription.deleteOne();

const createSubscription = (channelId, subscriberId) =>
  Subscription.create({
    channel: channelId,
    subscriber: subscriberId,
  });

const createNotification = (notification) => Notification.create(notification);

const getChannelSubscribers = (channelId, sortType, page, limit) =>
  Subscription.aggregatePaginate(
    Subscription.aggregate([
      {
        $match: {
          channel: new mongoose.Types.ObjectId(channelId),
        },
      },

      {
        $lookup: {
          from: "users",
          localField: "subscriber",
          foreignField: "_id",
          as: "subscriberDetails",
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
        $unwind: "$subscriberDetails",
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

const getSubscribedChannels = (userId, sortType, page, limit) =>
  Subscription.aggregatePaginate(
    Subscription.aggregate([
      {
        $match: {
          subscriber: new mongoose.Types.ObjectId(userId),
        },
      },

      {
        $lookup: {
          from: "users",
          localField: "channel",
          foreignField: "_id",
          as: "channelDetails",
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
        $unwind: "$channelDetails",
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

const subscriptionExists = (channelId, subscriberId) =>
  Subscription.exists({
    channel: channelId,
    subscriber: subscriberId,
  });

export {
  findUserById,
  findUserIdById,
  findSubscription,
  deleteSubscription,
  createSubscription,
  createNotification,
  getChannelSubscribers,
  getSubscribedChannels,
  subscriptionExists,
};
