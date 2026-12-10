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
  const { query, page, limit } = req.playlistSearch;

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

  await deletePlaylistService(playlistId, req.user._id);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Playlist deleted successfully"));
});

const updatePlaylist = asyncHandler(async (req, res) => {
  const playlist = req.playlist;
  const { name, description } = req.body;

  await updatePlaylistService(playlist, name, description);

  return res
    .status(200)
    .json(new APIResponse(200, playlist, "Playlist updated successfully!"));
});

const toggleVisibility = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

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
