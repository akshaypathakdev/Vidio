import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createPlaylist as createPlaylistService,
  getPlaylistById as getPlaylistByIdService,
  getUserPlaylists as getUserPlaylistsService,
  getUserPlaylistsByUsername as getUserPlaylistsByUsernameService,
  getMyPlaylists as getMyPlaylistsService,
  searchPlaylists as searchPlaylistsService,
  addVideoToPlaylist as addVideoToPlaylistService,
  removeVideoFromPlaylist as removeVideoFromPlaylistService,
  deletePlaylist as deletePlaylistService,
  updatePlaylist as updatePlaylistService,
  toggleVisibility as toggleVisibilityService,
} from "../services/playlist.service.js";

const createPlaylist = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { name, description = "", isPublic = true } = req.body;

  if (!name?.trim()) {
    throw new APIError(400, "Playlist name is required!");
  }

  if (typeof isPublic !== "boolean") {
    throw new APIError(400, "Playlist visibility must be a boolean!");
  }

  const playlist = await createPlaylistService(
    name,
    description,
    isPublic,
    req.user._id
  );

  if (!playlist) {
    throw new APIError(
      500,
      "Something went wrong while creating the playlist!"
    );
  }

  return res
    .status(201)
    .json(new APIResponse(201, playlist, "Playlist created successfully!"));
});

const getPlaylistById = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

  if (!playlistId) {
    throw new APIError(400, "Playlist id is required!");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new APIError(400, "Invalid playlist id!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const playlist = await getPlaylistByIdService(
    playlistId,
    req.user?._id,
    page,
    limit,
    sortType
  );

  return res
    .status(200)
    .json(
      new APIResponse(200, playlist, "User playlist fetched successfully!")
    );
});

const getUserPlaylists = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!userId) {
    throw new APIError(400, "User Id is required!");
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw new APIError(400, "invalid user Id");
  }

  const { page = 1, limit = 10 } = req.query;

  const playlists = await getUserPlaylistsService(
    userId,
    req.user?._id,
    page,
    limit
  );

  return res
    .status(200)
    .json(new APIResponse(200, playlists, "Playlists fetched successfully!"));
});

const getUserPlaylistsByUsername = asyncHandler(async (req, res) => {
  const { username } = req.params;

  const formattedPlaylists = await getUserPlaylistsByUsernameService(
    username,
    req.user?._id
  );

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        formattedPlaylists,
        "Channel playlists fetched successfully."
      )
    );
});

const getMyPlaylists = asyncHandler(async (req, res) => {
  const formattedPlaylists = await getMyPlaylistsService(req.user._id);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        formattedPlaylists,
        "User playlists fetched successfully."
      )
    );
});

const searchPlaylists = asyncHandler(async (req, res) => {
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

  const result = await searchPlaylistsService(
    query,
    req.user?._id,
    page,
    limit
  );

  return res.status(200).json(
    new APIResponse(
      200,
      {
        ...result,
      },
      "Playlists searched successfully."
    )
  );
});

const addVideoToPlaylist = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  const playlist = req.playlist;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  await addVideoToPlaylistService(videoId, playlist);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        playlist,
        "Video added to the playlist successfully!"
      )
    );
});

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  const playlist = req.playlist;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  await removeVideoFromPlaylistService(videoId, playlist);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        playlist,
        "Video removed from the playlist successfully!"
      )
    );
});

const deletePlaylist = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }
  const { playlistId } = req.params;

  if (!playlistId) {
    throw new APIError(400, "Playlist id is required!");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new APIError(400, "Invalid playlist id!");
  }

  await deletePlaylistService(playlistId, req.user._id);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Playlist deleted successfully"));
});

const updatePlaylist = asyncHandler(async (req, res) => {
  const playlist = req.playlist;
  const { name, description } = req.body;

  if (name === undefined && description === undefined) {
    throw new APIError(400, "At least one field is required!");
  }

  await updatePlaylistService(playlist, name, description);

  return res
    .status(200)
    .json(new APIResponse(200, playlist, "Playlist updated successfully!"));
});

const toggleVisibility = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

  if (!playlistId) {
    throw new APIError(400, "Playlist id is required!");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new APIError(400, "Invalid playlist id!");
  }

  const playlist = await toggleVisibilityService(playlistId, req.user._id);

  return res
    .status(200)
    .json(
      new APIResponse(200, playlist, "Visibility status updated successfully!")
    );
});

export {
  createPlaylist,
  getPlaylistById,
  getUserPlaylists,
  getMyPlaylists,
  searchPlaylists,
  addVideoToPlaylist,
  removeVideoFromPlaylist,
  deletePlaylist,
  updatePlaylist,
  toggleVisibility,
  getUserPlaylistsByUsername,
};
