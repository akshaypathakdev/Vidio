import mongoose from "mongoose";

import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  calculateChannelStats,
  getChannelVideos as getChannelVideosRepository,
} from "../repositories/dashboard.repository.js";

// Public: Get statistics of any channel using userId
const getChannelStats = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new APIError(400, "Invalid channel ID!");
  }

  const stats = await calculateChannelStats(userId);

  return res
    .status(200)
    .json(new APIResponse(200, stats, "Channel stats fetched successfully"));
});

// Get statistics of the currently authenticated user
const getCurrentUserStats = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const stats = await calculateChannelStats(req.user._id);

  return res
    .status(200)
    .json(
      new APIResponse(200, stats, "Your channel stats fetched successfully")
    );
});

// Get videos belonging to the currently authenticated user
const getChannelVideos = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const userId = req.user._id;

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const videos = await getChannelVideosRepository(
    userId,
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(new APIResponse(200, videos, "Channel videos fetched successfully!"));
});

export { getChannelStats, getCurrentUserStats, getChannelVideos };
