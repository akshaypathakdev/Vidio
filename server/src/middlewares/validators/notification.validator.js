import mongoose from "mongoose";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { APIError } from "../../utils/APIError.js";

const MAX_PAGE_SIZE = 100;

const validatePagination = asyncHandler(async (req, res, next) => {
  const { query } = req;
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

  req.notificationPagination = { page, limit };

  next();
});

const validateNotificationId = asyncHandler(async (req, res, next) => {
  const { notificationId } = req.params;

  if (!mongoose.isValidObjectId(notificationId)) {
    throw new APIError(400, "Invalid notification ID.");
  }

  next();
});

export { validatePagination, validateNotificationId };
