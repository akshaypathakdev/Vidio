import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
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

const sendInvitation = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { playlistId, userId } = req.params;

  if (!playlistId) {
    throw new APIError(400, "Playlist id is required!");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new APIError(400, "Invalid playlist id!");
  }

  const playlist = await findPlaylist({
    _id: playlistId,
    owner: req.user._id,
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

  if (userId === req.user._id.toString()) {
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
    invitedBy: req.user._id,
    playlist: playlistId,
    user: userId,
  });

  const notification = await createNotification({
    recipient: userId,
    sender: req.user._id,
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

  return res
    .status(201)
    .json(new APIResponse(201, invitation, "Invitation sent successfully!"));
});

const acceptInvitation = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { invitationId } = req.params;

  if (!invitationId) {
    throw new APIError(400, "Invitation id is required!");
  }

  if (!mongoose.isValidObjectId(invitationId)) {
    throw new APIError(400, "Invalid invitation id!");
  }

  const invitation = await findInvitation({
    _id: invitationId,
    user: req.user._id,
    status: "pending",
  });

  if (!invitation) {
    throw new APIError(404, "Invitation not found!");
  }

  invitation.status = "accepted";
  await saveInvitation(invitation);

  const notification = await createNotification({
    recipient: invitation.invitedBy,
    sender: req.user._id,
    type: "playlist_invitation_accepted",
    message: "Your playlist collaboration invitation was accepted",
    resource: invitation._id,
  });

  const io = getSocketIO();

  io.to(`userId:${invitation.invitedBy}`).emit("notification", notification);

  return res
    .status(200)
    .json(
      new APIResponse(200, invitation, "Invitation accepted successfully!")
    );
});

const rejectInvitation = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { invitationId } = req.params;

  if (!invitationId) {
    throw new APIError(400, "Invitation id is required!");
  }

  if (!mongoose.isValidObjectId(invitationId)) {
    throw new APIError(400, "Invalid invitation id!");
  }

  const invitation = await findInvitation({
    _id: invitationId,
    user: req.user._id,
    status: "pending",
  });

  if (!invitation) {
    throw new APIError(404, "Invitation not found!");
  }

  await deleteInvitation(invitation);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Invitation rejected successfully!"));
});

const cancelInvitation = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { invitationId } = req.params;

  if (!invitationId) {
    throw new APIError(400, "Invitation id is required!");
  }

  if (!mongoose.isValidObjectId(invitationId)) {
    throw new APIError(400, "Invalid invitation id!");
  }

  const invitation = await findInvitation({
    _id: invitationId,
    invitedBy: req.user._id,
    status: "pending",
  });

  if (!invitation) {
    throw new APIError(404, "Invitation not found or access denied!");
  }

  await deleteInvitation(invitation);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Invitation cancelled successfully!"));
});

const getInvitationById = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { invitationId } = req.params;

  if (!invitationId) {
    throw new APIError(400, "Invitation id is required!");
  }

  if (!mongoose.isValidObjectId(invitationId)) {
    throw new APIError(400, "Invalid invitation id!");
  }

  const invitation = await findInvitation({
    _id: invitationId,
    $or: [{ user: req.user._id }, { invitedBy: req.user._id }],
  });

  if (!invitation) {
    throw new APIError(404, "Invitation not found or access denied!");
  }

  return res
    .status(200)
    .json(new APIResponse(200, invitation, "Invitation fetched successfully!"));
});

const removeCollaborator = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { playlistId, userId } = req.params;

  if (!playlistId) {
    throw new APIError(400, "Playlist id is required!");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new APIError(400, "Invalid playlist id!");
  }

  if (!userId) {
    throw new APIError(400, "User id is required!");
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw new APIError(400, "Invalid user id!");
  }

  // Only the playlist owner can remove collaborators
  const playlist = await findPlaylist({
    _id: playlistId,
    owner: req.user._id,
  });

  if (!playlist) {
    throw new APIError(404, "Playlist not found or access denied!");
  }

  const collaboration = await findAcceptedCollaboration(playlistId, userId);

  if (!collaboration) {
    throw new APIError(404, "Collaborator not found!");
  }

  await deleteInvitation(collaboration);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Collaborator removed successfully!"));
});

const getAllInvitations = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const invitations = await getAllInvitationsRepository(
    req.user._id,
    null,
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(200, invitations, "Invitations fetched successfully!")
    );
});

const getAllPendingInvitations = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const invitations = await getAllInvitationsRepository(
    req.user._id,
    "pending",
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(200, invitations, "Invitations fetched successfully!")
    );
});

const getAllAcceptedInvitations = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const invitations = await getAllInvitationsRepository(
    req.user._id,
    "accepted",
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(200, invitations, "Invitations fetched successfully!")
    );
});

const getAllSentInvitations = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const invitations = await getAllSentInvitationsRepository(
    req.user._id,
    null,
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        invitations,
        "Sent invitations fetched successfully!"
      )
    );
});

const getAllSentPendingInvitations = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const invitations = await getAllSentInvitationsRepository(
    req.user._id,
    "pending",
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        invitations,
        "Pending sent invitations fetched successfully!"
      )
    );
});

const getAllSentAcceptedInvitations = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const invitations = await getAllSentInvitationsRepository(
    req.user._id,
    "accepted",
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        invitations,
        "Accepted sent invitations fetched successfully!"
      )
    );
});

const getAllCollaborators = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  if (!playlistId) {
    throw new APIError(400, "Playlist id is required!");
  }

  if (!mongoose.isValidObjectId(playlistId)) {
    throw new APIError(400, "Invalid playlist id!");
  }

  const collaborators = await getAllCollaboratorsRepository(
    playlistId,
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(200, collaborators, "Collaborators fetched successfully!")
    );
});

export {
  sendInvitation,
  acceptInvitation,
  rejectInvitation,
  cancelInvitation,
  getInvitationById,
  removeCollaborator,
  getAllInvitations,
  getAllPendingInvitations,
  getAllAcceptedInvitations,
  getAllSentInvitations,
  getAllSentPendingInvitations,
  getAllSentAcceptedInvitations,
  getAllCollaborators,
};
