import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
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

const createPlaylist = (name, description, isPublic, userId) =>
  createPlaylistRepository({
    name,
    description,
    isPublic,
    owner: userId,
  });

const getPlaylistById = async (playlistId, userId, page, limit, sortType) => {
  const pageNumber = Number(page);
  const limitNumber = Number(limit);
  const skip = (pageNumber - 1) * limitNumber;

  const playlist = await getPlaylistByIdRepository(
    playlistId,
    userId,
    sortType,
    skip,
    limitNumber
  );

  if (!playlist.length) {
    throw new APIError(404, "Playlist not found or is private!");
  }

  return playlist;
};

const getUserPlaylists = async (userId, currentUserId, page, limit) => {
  const user = await findUserById(userId);

  if (!user) {
    throw new APIError(404, "User not found!");
  }

  const isProfileOwner =
    currentUserId?.toString() === userId;

  const acceptedCollaborations = await findAcceptedCollaborations(
    new mongoose.Types.ObjectId(userId)
  );

  const collaborativePlaylistIds = acceptedCollaborations.map(
    (collaboration) => collaboration.playlist
  );

  const currentUserObjectId =
    currentUserId && mongoose.isValidObjectId(currentUserId)
      ? new mongoose.Types.ObjectId(currentUserId)
      : null;

  const playlists = await getUserPlaylistsRepository(
    userId,
    collaborativePlaylistIds,
    isProfileOwner,
    currentUserObjectId,
    page,
    limit
  );

  // if (playlists.docs.length === 0) {
  //   throw new APIError(404, "No playlists found!");
  // }

  return playlists;
};

const getUserPlaylistsByUsername = async (username, currentUserId) => {
  const channelOwner = await findChannelOwner(username);

  if (!channelOwner) {
    throw new APIError(404, "Channel not found.");
  }

  const channelOwnerId = channelOwner._id;

  const isProfileOwner =
    currentUserId?.toString() === channelOwnerId.toString();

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

  return formattedPlaylists;
};

const getMyPlaylists = async (userId) => {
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

  return formattedPlaylists;
};

const searchPlaylists = async (query, userId, page, limit) => {
  const skip = (page - 1) * limit;

  // Escape special regex characters.
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const searchRegex = new RegExp(escapedQuery, "i");

  // Public playlists are visible to everyone.
  // Private playlists are visible only to their owners.
  const visibilityConditions = [{ isPublic: true }];

  if (userId) {
    visibilityConditions.push({ owner: userId });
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

  return {
    docs,
    totalDocs,
    totalPages,
    page,
    limit,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1 && totalPages > 0,
  };
};

const addVideoToPlaylist = async (videoId, playlist) => {
  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found!");
  }

  if (playlist.videos.some((id) => id.toString() === videoId)) {
    throw new APIError(400, "Video already exists in the playlist!");
  }

  playlist.videos.push(videoId);

  await savePlaylist(playlist);

  return playlist;
};

const removeVideoFromPlaylist = async (videoId, playlist) => {
  if (!playlist.videos.some((id) => id.toString() === videoId)) {
    throw new APIError(404, "Video does not exist in the playlist!");
  }

  playlist.videos.pull(videoId);

  await savePlaylist(playlist);

  return playlist;
};

const deletePlaylist = async (playlistId, userId) => {
  const playlist = await findOwnedPlaylist(playlistId, userId);

  if (!playlist) {
    throw new APIError(404, "Playlist not found or access denied!");
  }

  await deletePlaylistRepository(playlist);
};

const updatePlaylist = async (playlist, name, description) => {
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

  return playlist;
};

const toggleVisibility = async (playlistId, userId) => {
  const playlist = await findOwnedPlaylist(playlistId, userId);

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

  return playlist;
};

export {
  createPlaylist,
  getPlaylistById,
  getUserPlaylists,
  getUserPlaylistsByUsername,
  getMyPlaylists,
  searchPlaylists,
  addVideoToPlaylist,
  removeVideoFromPlaylist,
  deletePlaylist,
  updatePlaylist,
  toggleVisibility,
};
