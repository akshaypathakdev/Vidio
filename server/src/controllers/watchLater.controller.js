import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  addToWatchLater as addToWatchLaterService,
  removeFromWatchLater as removeFromWatchLaterService,
  getWatchLaterVideos as getWatchLaterVideosService,
} from "../services/watchLater.service.js";

const addToWatchLater = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  const watchLater = await addToWatchLaterService(videoId, req.user._id);

  return res
    .status(201)
    .json(
      new APIResponse(
        201,
        watchLater,
        "Video added to watch later successfully!"
      )
    );
});

const removeFromWatchLater = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  await removeFromWatchLaterService(videoId, req.user._id);

  return res
    .status(200)
    .json(
      new APIResponse(200, null, "Video removed from watch later successfully!")
    );
});

const getWatchLaterVideos = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const watchLaterVideos = await getWatchLaterVideosService(
    req.user._id,
    sortType,
    page,
    limit
  );

  // if (watchLaterVideos.docs.length === 0) {
  //     throw new APIError(404, "No watch later videos found");
  // }

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        watchLaterVideos,
        "watch later videos fetched successfully"
      )
    );
});

export { addToWatchLater, removeFromWatchLater, getWatchLaterVideos };
