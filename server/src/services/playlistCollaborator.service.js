import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { getSocketIO } from "../sockets/socket.manager.js";
import {
  findPlaylist,
  findUserById,
  createInvitation,
  createNotification,
  findInvitation,
  saveInvitation,
  deleteInvitation,
  getAllInvitations as getAllInvitationsRepository,
  getAllSentInvitations as getAllSentInvitationsRepository,
  getAllCollaborators as getAllCollaboratorsRepository,
  findAcceptedCollaboration,
} from "../repositories/playlistCollaborator.repository.js";

const sendInvitation = async (playlistId, userId, ownerId) => {
  const playlist = await findPlaylist({
    _id: playlistId,
    owner: ownerId,
  });

  if (!playlist) {
    throw new APIError(404, "Playlist not found or access denied!");
  }

  if(!playlist.isPublic){
    throw new APIError(401, "Private playlists cannot have collaborators!");
  }

  if (!userId) {
    throw new APIError(400, "User Id is required!");
  }

  if (userId === ownerId.toString()) {
    throw new APIError(400, "You cannot invite yourself to collaborate!");
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw new APIError(400, "invalid user Id");
  }

  const user = await findUserById(userId);

  if (!user) {
    throw new APIError(404, "User not found!");
  }

  const invitation = await createInvitation({
    invitedBy: ownerId,
    playlist: playlistId,
    user: userId,
  });

  const notification = await createNotification({
    recipient: userId,
    sender: ownerId,
    type: "playlist_invitation",
    message: "You have been invited to collaborate on a playlist",
    resource: playlistId,
  });

  const io = getSocketIO();

  io.to(`userId:${userId}`).emit("notification", notification);

  //   if (!invitation) {
  //     throw new APIError(
  //       500,
  //       "Something went wrong while creating the invitation!"
  //     );
  //   }

  return invitation;
};

const acceptInvitation = async (invitationId, userId) => {
  const invitation = await findInvitation({
    _id: invitationId,
    user: userId,
    status: "pending",
  });

  if (!invitation) {
    throw new APIError(404, "Invitation not found!");
  }

  invitation.status = "accepted";
  await saveInvitation(invitation);

  const notification = await createNotification({
    recipient: invitation.invitedBy,
    sender: userId,
    type: "playlist_invitation_accepted",
    message: "Your playlist collaboration invitation was accepted",
    resource: invitation._id,
  });

  const io = getSocketIO();

  io.to(`userId:${invitation.invitedBy}`).emit("notification", notification);

  return invitation;
};

const rejectInvitation = async (invitationId, userId) => {
  const invitation = await findInvitation({
    _id: invitationId,
    user: userId,
    status: "pending",
  });

  if (!invitation) {
    throw new APIError(404, "Invitation not found!");
  }

  await deleteInvitation(invitation);
};

const cancelInvitation = async (invitationId, userId) => {
  const invitation = await findInvitation({
    _id: invitationId,
    invitedBy: userId,
    status: "pending",
  });

  if (!invitation) {
    throw new APIError(404, "Invitation not found or access denied!");
  }

  await deleteInvitation(invitation);
};

const getInvitationById = async (invitationId, userId) => {
  const invitation = await findInvitation({
    _id: invitationId,
    $or: [{ user: userId }, { invitedBy: userId }],
  });

  if (!invitation) {
    throw new APIError(404, "Invitation not found or access denied!");
  }

  return invitation;
};

const removeCollaborator = async (playlistId, userId, ownerId) => {
  // Only the playlist owner can remove collaborators
  const playlist = await findPlaylist({
    _id: playlistId,
    owner: ownerId,
  });

  if (!playlist) {
    throw new APIError(404, "Playlist not found or access denied!");
  }

  const collaboration = await findAcceptedCollaboration(playlistId, userId);

  if (!collaboration) {
    throw new APIError(404, "Collaborator not found!");
  }

  await deleteInvitation(collaboration);
};

const getAllInvitations = (userId, status, sortType, page, limit) =>
  getAllInvitationsRepository(userId, status, sortType, page, limit);

const getAllSentInvitations = (userId, status, sortType, page, limit) =>
  getAllSentInvitationsRepository(userId, status, sortType, page, limit);

const getAllCollaborators = (playlistId, sortType, page, limit) =>
  getAllCollaboratorsRepository(playlistId, sortType, page, limit);

export {
  sendInvitation,
  acceptInvitation,
  rejectInvitation,
  cancelInvitation,
  getInvitationById,
  removeCollaborator,
  getAllInvitations,
  getAllSentInvitations,
  getAllCollaborators,
};
