import mongoose from "mongoose";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { APIError } from "../../utils/APIError.js";

const validateChannelId = asyncHandler(async (req, res, next) => {
  const { channelId } = req.params;

  // Validate channel ID
  if (!channelId) {
    throw new APIError(400, "Channel ID is required!");
  }

  if (!mongoose.isValidObjectId(channelId)) {
    throw new APIError(400, "Invalid channel ID!");
  }

  next();
});

const validateChannelQueryId = asyncHandler(async (req, res, next) => {
  const { channelId } = req.params;

  if (!mongoose.isValidObjectId(channelId)) {
    throw new APIError(400, "Invalid channel ID");
  }

  next();
});

const validateUserId = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  if (!mongoose.isValidObjectId(userId)) {
    throw new APIError(400, "Invalid user ID");
  }

  next();
});

const validateChannelStatusId = asyncHandler(async (req, res, next) => {
  const { channelId } = req.params;

  if (!channelId) {
    throw new APIError(400, "Channel id is required!");
  }

  if (!mongoose.isValidObjectId(channelId)) {
    throw new APIError(400, "Invalid channel id!");
  }

  next();
});

export {
  validateChannelId,
  validateChannelQueryId,
  validateUserId,
  validateChannelStatusId,
};
