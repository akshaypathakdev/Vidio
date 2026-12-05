import { Router } from "express";

import {
  addVideoToPlaylist,
  createPlaylist,
  deletePlaylist,
  getPlaylistById,
  getUserPlaylists,
  getMyPlaylists,
  removeVideoFromPlaylist,
  toggleVisibility,
  updatePlaylist,
  getUserPlaylistsByUsername,
  searchPlaylists,
} from "../controllers/playlist.controller.js";

import {
  verifyJWT,
  optionalVerifyJWT,
} from "../middlewares/auth.middleware.js";
import { isEmailVerified } from "../middlewares/emailVerification.middleware.js";
import { verifyPlaylistEditor } from "../middlewares/authPlaylist.middleware.js";
import {
  validateCreatePlaylist,
  validatePlaylistId,
  validatePlaylistUpdate,
  validateSearchPlaylists,
  validateUserId,
  validateVideoId,
} from "../middlewares/validators/playlist.validator.js";

const router = Router();

// Create a playlist.
router.post(
  "/",
  verifyJWT,
  isEmailVerified,
  validateCreatePlaylist,
  createPlaylist
);

// Fetch the authenticated user's playlists.
router.get("/user/me", verifyJWT, getMyPlaylists);

// Fetch playlists by username.
// Public access; the controller must enforce playlist visibility.
router.get(
  "/user/username/:username",
  optionalVerifyJWT,
  getUserPlaylistsByUsername
);

// Fetch playlists belonging to a specific user.
// Public access; the controller must enforce playlist visibility.
router
  .get("/user/:userId", optionalVerifyJWT, validateUserId, getUserPlaylists);

// Add a video to a playlist.
router.patch(
  "/add/:videoId/:playlistId",
  verifyJWT,
  isEmailVerified,
  validatePlaylistId,
  verifyPlaylistEditor,
  validateVideoId,
  addVideoToPlaylist
);

router.get(
  "/search",
  optionalVerifyJWT,
  validateSearchPlaylists,
  searchPlaylists
);

// Remove a video from a playlist.
router.patch(
  "/remove/:videoId/:playlistId",
  verifyJWT,
  isEmailVerified,
  validatePlaylistId,
  verifyPlaylistEditor,
  validateVideoId,
  removeVideoFromPlaylist
);

// Change playlist visibility.
router.patch(
  "/:playlistId/visibility",
  verifyJWT,
  isEmailVerified,
  validatePlaylistId,
  verifyPlaylistEditor,
  toggleVisibility
);

// Fetch, update, or delete a playlist by ID.
router
  .route("/:playlistId")
  .get(optionalVerifyJWT, validatePlaylistId, getPlaylistById)
  .patch(
    verifyJWT,
    isEmailVerified,
    validatePlaylistId,
    verifyPlaylistEditor,
    validatePlaylistUpdate,
    updatePlaylist
  )
  .delete(
    verifyJWT,
    isEmailVerified,
    validatePlaylistId,
    verifyPlaylistEditor,
    deletePlaylist
  );

export default router;
