import mongoose from "mongoose";

import { asyncHandler } from "../utils/asyncHandler.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import {
  getNotifications,
  countUnreadNotifications,
  markNotificationAsRead as markNotificationAsReadRepository,
  markAllNotificationsAsRead as markAllNotificationsAsReadRepository,
} from "../repositories/notification.repository.js";

const MAX_PAGE_SIZE = 100;

const validatePagination = (query) => {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);

  if (!Number.isSafeInteger(page) || page < 1) {
    throw new APIError(400, "Page must be a positive integer.");
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
    throw new APIError(
      400,
      `Limit must be an integer between 1 and ${MAX_PAGE_SIZE}.`
    );
  }

  return { page, limit };
};

const getUserNotifications = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page, limit } = validatePagination(req.query);

  const notifications = await getNotifications(req.user._id, page, limit);

  return res
    .status(200)
    .json(
      new APIResponse(200, notifications, "Notifications fetched successfully!")
    );
});

const getUnreadNotifications = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page, limit } = validatePagination(req.query);

  const notifications = await getNotifications(
    req.user._id,
    page,
    limit,
    true
  );

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        notifications,
        "Unread notifications fetched successfully!"
      )
    );
});

const getUnreadNotificationCount = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const unreadCount = await countUnreadNotifications(req.user._id);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        { unreadCount },
        "Unread notification count fetched successfully!"
      )
    );
});

const markNotificationAsRead = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { notificationId } = req.params;

  if (!mongoose.isValidObjectId(notificationId)) {
    throw new APIError(400, "Invalid notification ID.");
  }

  const notification = await markNotificationAsReadRepository(
    notificationId,
    req.user._id
  );

  if (!notification) {
    throw new APIError(404, "Notification not found!");
  }

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        notification,
        "Notification marked as read successfully!"
      )
    );
});

const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const result = await markAllNotificationsAsReadRepository(req.user._id);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        { modifiedCount: result.modifiedCount },
        "All notifications marked as read successfully!"
      )
    );
});

export {
  getUserNotifications,
  getUnreadNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};
