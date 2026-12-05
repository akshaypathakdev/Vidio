import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createPlaylist as createPlaylistRepository,
  getPlaylistById as getPlaylistByIdRepository,
  findUserById,
  findAcceptedCollaborations,
  getUserPlaylists as getUserPlaylistsRepository,
  findChannelOwner,
  findOwnedPlaylists,
  findCollaborativePlaylists,
  findMyOwnedPlaylists,
  findMyCollaborativePlaylists,
  searchPlaylists as searchPlaylistsRepository,
  findVideoById,
  savePlaylist,
  findOwnedPlaylist,
  deletePlaylist as deletePlaylistRepository,
  findCollaboratorByPlaylist,
} from "../repositories/playlist.repository.js";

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

  const playlist = await createPlaylistRepository({
    name,
    description,
    isPublic,
    owner: req.user._id,
  });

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

  const pageNumber = Number(page);
  const limitNumber = Number(limit);
  const skip = (pageNumber - 1) * limitNumber;

  const playlist = await getPlaylistByIdRepository(
    playlistId,
    req.user?._id,
    sortType,
    skip,
    limitNumber
  );

  if (!playlist.length) {
    throw new APIError(404, "Playlist not found or is private!");
  }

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

  const user = await findUserById(userId);

  if (!user) {
    throw new APIError(404, "User not found!");
  }

  const { page = 1, limit = 10 } = req.query;

  const isProfileOwner = req.user?._id?.toString() === userId;

  const acceptedCollaborations = await findAcceptedCollaborations(
    new mongoose.Types.ObjectId(userId)
  );

  const collaborativePlaylistIds = acceptedCollaborations.map(
    (collaboration) => collaboration.playlist
  );

  const currentUserId =
    req.user?._id && mongoose.isValidObjectId(req.user._id)
      ? new mongoose.Types.ObjectId(req.user._id)
      : null;

  const playlists = await getUserPlaylistsRepository(
    userId,
    collaborativePlaylistIds,
    isProfileOwner,
    currentUserId,
    page,
    limit
  );

  // if (playlists.docs.length === 0) {
  //   throw new APIError(404, "No playlists found!");
  // }

  return res
    .status(200)
    .json(new APIResponse(200, playlists, "Playlists fetched successfully!"));
});

const getUserPlaylistsByUsername = asyncHandler(async (req, res) => {
  const { username } = req.params;

  const channelOwner = await findChannelOwner(username);

  if (!channelOwner) {
    throw new APIError(404, "Channel not found.");
  }

  const channelOwnerId = channelOwner._id;

  const isProfileOwner =
    req.user?._id?.toString() === channelOwnerId.toString();

  // 1. Find playlists owned by this channel.
  const ownedPlaylists = await findOwnedPlaylists(
    channelOwnerId,
    isProfileOwner
  );

  // 2. Find accepted collaborations for this channel owner.
  const acceptedCollaborations = await findAcceptedCollaborations(
    channelOwnerId
  );

  // console.log("Channel owner:", channelOwner.username);
  // console.log("Accepted collaborations:", acceptedCollaborations);

  const collaborativePlaylistIds = acceptedCollaborations.map(
    (collaboration) => collaboration.playlist
  );

  // 3. Fetch collaborative playlists.
  const collaborativePlaylists = collaborativePlaylistIds.length
    ? await findCollaborativePlaylists(
        collaborativePlaylistIds,
        isProfileOwner
      )
    : [];

  // 4. Combine both lists without duplicates.
  const playlistsById = new Map();

  for (const playlist of ownedPlaylists) {
    playlistsById.set(playlist._id.toString(), {
      ...playlist,
      isOwner: isProfileOwner,
      isCollaborative: false,
    });
  }

  for (const playlist of collaborativePlaylists) {
    const id = playlist._id.toString();

    // If the user owns the playlist, don't mark it as collaborative.
    const isOwner = playlist.owner.toString() === channelOwnerId.toString();

    playlistsById.set(id, {
      ...playlist,
      isOwner,
      isCollaborative: !isOwner,
    });
  }

  const formattedPlaylists = [...playlistsById.values()].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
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
  const userId = req.user._id;

  // Find accepted collaborations for the current user.
  const acceptedCollaborations = await findAcceptedCollaborations(userId);

  const collaborativePlaylistIds = acceptedCollaborations.map(
    (collaboration) => collaboration.playlist
  );

  // Fetch owned playlists.
  const ownedPlaylists = await findMyOwnedPlaylists(userId);

  // Fetch playlists where the current user is a collaborator.
  const collaborativePlaylists = collaborativePlaylistIds.length
    ? await findMyCollaborativePlaylists(collaborativePlaylistIds)
    : [];

  // Combine playlists without duplicates.
  const playlistsById = new Map();

  for (const playlist of ownedPlaylists) {
    playlistsById.set(playlist._id.toString(), {
      ...playlist,
      isOwner: true,
      isCollaborative: false,
    });
  }

  for (const playlist of collaborativePlaylists) {
    const id = playlist._id.toString();
    const isOwner = playlist.owner.toString() === userId.toString();

    playlistsById.set(id, {
      ...playlist,
      isOwner,
      isCollaborative: !isOwner,
    });
  }

  const formattedPlaylists = [...playlistsById.values()].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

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

  const skip = (page - 1) * limit;

  // Escape special regex characters.
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const searchRegex = new RegExp(escapedQuery, "i");

  // Public playlists are visible to everyone.
  // Private playlists are visible only to their owners.
  const visibilityConditions = [{ isPublic: true }];

  if (req.user?._id) {
    visibilityConditions.push({ owner: req.user._id });
  }

  const result = await searchPlaylistsRepository(
    searchRegex,
    visibilityConditions,
    skip,
    limit
  );

  const docs = result[0]?.docs ?? [];
  const totalDocs = result[0]?.metadata[0]?.totalDocs ?? 0;
  const totalPages = Math.ceil(totalDocs / limit);

  return res.status(200).json(
    new APIResponse(
      200,
      {
        docs,
        totalDocs,
        totalPages,
        page,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1 && totalPages > 0,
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

  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found!");
  }

  if (playlist.videos.some((id) => id.toString() === videoId)) {
    throw new APIError(400, "Video already exists in the playlist!");
  }

  playlist.videos.push(videoId);

  await savePlaylist(playlist);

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

  if (!playlist.videos.some((id) => id.toString() === videoId)) {
    throw new APIError(404, "Video does not exist in the playlist!");
  }

  playlist.videos.pull(videoId);

  await savePlaylist(playlist);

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

  const playlist = await findOwnedPlaylist(playlistId, req.user._id);

  if (!playlist) {
    throw new APIError(404, "Playlist not found or access denied!");
  }

  await deletePlaylistRepository(playlist);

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

  if (name !== undefined) {
    if (!name.trim()) {
      throw new APIError(400, "Playlist name cannot be empty!");
    }

    playlist.name = name;
  }

  if (description !== undefined) {
    playlist.description = description;
  }

  await savePlaylist(playlist);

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

  const playlist = await findOwnedPlaylist(playlistId, req.user._id);

  if (!playlist) {
    throw new APIError(404, "Playlist not found or access denied!");
  }

  const collaborator = await findCollaboratorByPlaylist(playlistId);

  if (collaborator) {
    throw new APIError(
      401,
      "This playlist have collaborator or pending collaborator, thus it cannot be made private"
    );
  }

  playlist.isPublic = !playlist.isPublic;
  await savePlaylist(playlist);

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
