import mongoose from "mongoose";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { APIError } from "../../utils/APIError.js";

const validateCreatePlaylist = asyncHandler(async (req, res, next) => {
  const { name, isPublic = true } = req.body;

  if (!name?.trim()) {
    throw new APIError(400, "Playlist name is required!");
  }

  if (typeof isPublic !== "boolean") {
    throw new APIError(400, "Playlist visibility must be a boolean!");
  }

  next();
});

const validatePlaylistId = asyncHandler(async (req, res, next) => {
  const { playlistId } = req.params;

  if (!playlistId) {
    throw new APIError(400, "Playlist id is required!");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new APIError(400, "Invalid playlist id!");
  }

  next();
});

const validateUserId = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  if (!userId) {
    throw new APIError(400, "User Id is required!");
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw new APIError(400, "invalid user Id");
  }

  next();
});

const validateSearchPlaylists = asyncHandler(async (req, res, next) => {
  const query = req.query.q?.trim();

  if (!query || query.length < 2) {
    throw new APIError(400, "Search query must contain at least 2 characters.");
  }

  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isNaN(parsedLimit)
    ? 10
    : Math.min(Math.max(parsedLimit, 1), 20);

  const parsedPage = Number.parseInt(req.query.page, 10);
  const page = Number.isNaN(parsedPage) ? 1 : Math.max(parsedPage, 1);

  req.playlistSearch = { query, page, limit };

  next();
});

const validateVideoId = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  next();
});

const validatePlaylistUpdate = asyncHandler(async (req, res, next) => {
  const { name, description } = req.body;

  if (name === undefined && description === undefined) {
    throw new APIError(400, "At least one field is required!");
  }

  if (name !== undefined) {
    if (!name.trim()) {
      throw new APIError(400, "Playlist name cannot be empty!");
    }
  }

  next();
});

export {
  validateCreatePlaylist,
  validatePlaylistId,
  validateUserId,
  validateSearchPlaylists,
  validateVideoId,
  validatePlaylistUpdate,
};
