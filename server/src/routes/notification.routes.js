import { Router } from "express";

import {
  getUserNotifications,
  getUnreadNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../controllers/notification.controller.js";

import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
  validateNotificationId,
  validatePagination,
} from "../middlewares/validators/notification.validator.js";

const router = Router();

// All notification routes require authentication.
router.use(verifyJWT);

// Fetch notifications.
router.get("/", validatePagination, getUserNotifications);

// Fetch unread notifications and their count.
router.get("/unread", validatePagination, getUnreadNotifications);
router.get("/unread-count", getUnreadNotificationCount);

// Mark notifications as read.
router.patch("/read-all", markAllNotificationsAsRead);
router.patch(
  "/:notificationId/read",
  validateNotificationId,
  markNotificationAsRead
);

export default router;
