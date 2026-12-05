import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import {
  sendInvitation as sendInvitationService,
  acceptInvitation as acceptInvitationService,
  rejectInvitation as rejectInvitationService,
  cancelInvitation as cancelInvitationService,
  getInvitationById as getInvitationByIdService,
  removeCollaborator as removeCollaboratorService,
  getAllInvitations as getAllInvitationsService,
  getAllSentInvitations as getAllSentInvitationsService,
  getAllCollaborators as getAllCollaboratorsService,
} from "../services/playlistCollaborator.service.js";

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

  const invitation = await sendInvitationService(
    playlistId,
    userId,
    req.user._id
  );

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

  const invitation = await acceptInvitationService(
    invitationId,
    req.user._id
  );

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

  await rejectInvitationService(invitationId, req.user._id);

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

  await cancelInvitationService(invitationId, req.user._id);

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

  const invitation = await getInvitationByIdService(
    invitationId,
    req.user._id
  );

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

  await removeCollaboratorService(playlistId, userId, req.user._id);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Collaborator removed successfully!"));
});

const getAllInvitations = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { page = 1, limit = 10, sortType = "desc" } = req.query;

  const invitations = await getAllInvitationsService(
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

  const invitations = await getAllInvitationsService(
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

  const invitations = await getAllInvitationsService(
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

  const invitations = await getAllSentInvitationsService(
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

  const invitations = await getAllSentInvitationsService(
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

  const invitations = await getAllSentInvitationsService(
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

  const collaborators = await getAllCollaboratorsService(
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
