import { APIError } from "../utils/APIError.js";
import {
  getNotifications,
  countUnreadNotifications,
  markNotificationAsRead as markNotificationAsReadRepository,
  markAllNotificationsAsRead as markAllNotificationsAsReadRepository,
} from "../repositories/notification.repository.js";

const getUserNotifications = (userId, page, limit) =>
  getNotifications(userId, page, limit);

const getUnreadNotifications = (userId, page, limit) =>
  getNotifications(userId, page, limit, true);

const getUnreadNotificationCount = (userId) => countUnreadNotifications(userId);

const markNotificationAsRead = async (notificationId, userId) => {
  const notification = await markNotificationAsReadRepository(
    notificationId,
    userId
  );

  if (!notification) {
    throw new APIError(404, "Notification not found!");
  }

  return notification;
};

const markAllNotificationsAsRead = (userId) =>
  markAllNotificationsAsReadRepository(userId);

export {
  getUserNotifications,
  getUnreadNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};
