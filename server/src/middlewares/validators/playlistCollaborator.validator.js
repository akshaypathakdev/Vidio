import mongoose from "mongoose";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { APIError } from "../../utils/APIError.js";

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

const validateInvitationId = asyncHandler(async (req, res, next) => {
  const { invitationId } = req.params;

  if (!invitationId) {
    throw new APIError(400, "Invitation id is required!");
  }

  if (!mongoose.isValidObjectId(invitationId)) {
    throw new APIError(400, "Invalid invitation id!");
  }

  next();
});

const validateCollaboratorUserId = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  if (!userId) {
    throw new APIError(400, "User id is required!");
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw new APIError(400, "Invalid user id!");
  }

  next();
});

export {
  validatePlaylistId,
  validateInvitationId,
  validateCollaboratorUserId,
};
