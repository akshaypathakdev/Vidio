import { Notification } from "../models/notification.model.js";

const buildNotificationsPipeline = (recipientId, unreadOnly = false) => {
  const match = { recipient: recipientId };

  if (unreadOnly) {
    match.isRead = false;
  }

  return Notification.aggregate([
    {
      $match: match,
    },
    {
      $sort: { createdAt: -1 },
    },
    {
      $lookup: {
        from: "users",
        localField: "sender",
        foreignField: "_id",
        as: "senderDetails",
      },
    },
    {
      $unwind: {
        path: "$senderDetails",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        recipient: 1,
        type: 1,
        message: 1,
        resource: 1,
        isRead: 1,
        createdAt: 1,
        updatedAt: 1,
        videoId: 1,
        sender: {
          $cond: [
            { $ifNull: ["$senderDetails._id", false] },
            {
              _id: "$senderDetails._id",
              username: "$senderDetails.username",
              fullName: "$senderDetails.fullName",
              avatar: "$senderDetails.avatar",
            },
            null,
          ],
        },
      },
    },
  ]);
};

const getNotifications = (recipientId, page, limit, unreadOnly = false) =>
  Notification.aggregatePaginate(
    buildNotificationsPipeline(recipientId, unreadOnly),
    { page, limit }
  );

const countUnreadNotifications = (recipientId) =>
  Notification.countDocuments({
    recipient: recipientId,
    isRead: false,
  });

const markNotificationAsRead = (notificationId, recipientId) =>
  Notification.findOneAndUpdate(
    {
      _id: notificationId,
      recipient: recipientId,
    },
    {
      $set: { isRead: true },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

const markAllNotificationsAsRead = (recipientId) =>
  Notification.updateMany(
    {
      recipient: recipientId,
      isRead: false,
    },
    {
      $set: { isRead: true },
    }
  );

export {
  getNotifications,
  countUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};
