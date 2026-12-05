import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  findVideoById,
  findWatchLater,
  createWatchLater,
  deleteWatchLater,
  getWatchLaterVideos as getWatchLaterVideosRepository,
} from "../repositories/watchLater.repository.js";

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

  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found!");
  }

  const alreadyExists = await findWatchLater(videoId, req.user._id);

  if (alreadyExists) {
    throw new APIError(400, "Video already exists in watch later!");
  }

  const watchLater = await createWatchLater(videoId, req.user._id);

  if (!watchLater) {
    throw new APIError(500, "Video could not be added to watch later!");
  }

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

  const doesExist = await findWatchLater(videoId, req.user._id);

  if (!doesExist) {
    throw new APIError(400, "Video does not exist in watch later!");
  }

  await deleteWatchLater(doesExist);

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

  const watchLaterVideos = await getWatchLaterVideosRepository(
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
