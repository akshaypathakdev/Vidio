import { Router } from "express";
import {
  changePassword,
  getCurrentUser,
  getUserChannelProfile,
  getWatchHistory,
  loginUser,
  logoutUser,
  verifyEmail,
  resendVerificationEmail,
  refreshAccessToken,
  registerUser,
  updateAbout,
  updateFiles,
  updateUserDetails,
  clearWatchHistory,
  removeVideoFromWatchHistory,
  forgotPassword,
  resetPassword,
  changeEmail,
  verifyEmailChange,
  generateSocketToken,
  searchUsers,
} from "../controllers/user.controller.js";

import {
  validateChangedPassword,
  validateLoginUser,
  validateRegisterUser,
  validateRegisterRequiredFields,
  validateVerificationToken,
  validateRequiredEmail,
  validateForgotPasswordEmail,
  validatePasswordChangeFields,
  validateResetPassword,
  validateChangeEmail,
  validateEmailChangeToken,
  validateSearchUsers,
  validateAbout,
  validateUserDetails,
  validateUpdateFiles,
  validateUsername,
  validateVideoId,
} from "../middlewares/validators/user.validator.js";

import {
  loginLimiter,
  registerLimiter,
  forgotPasswordLimiter,
} from "../middlewares/rateLimit.middleware.js";

import { upload } from "../middlewares/multer.middleware.js";
import {
  verifyJWT,
  optionalVerifyJWT,
} from "../middlewares/auth.middleware.js";
import { isEmailVerified } from "../middlewares/emailVerification.middleware.js";

const router = Router();

/* Authentication                                                             */

// Register
router.route("/register").post(
  registerLimiter,
  upload.fields([
    {
      name: "avatar",
      maxCount: 1,
    },
    {
      name: "coverImage",
      maxCount: 1,
    },
  ]),
  validateRegisterUser,
  validateRegisterRequiredFields,
  registerUser
);

// Login
router.route("/login").post(loginLimiter, validateLoginUser, loginUser);

// Logout
router.route("/logout").post(verifyJWT, logoutUser);

// Refresh access token
router.route("/refresh-token").post(refreshAccessToken);

//Get socket token
router.route("/socket-token").get(verifyJWT, generateSocketToken);

/* Email Verification                                                         */

// Verify email
router
  .route("/verify-email/:token")
  .get(validateVerificationToken, verifyEmail);

// Resend verification email
router
  .route("/resend-verification-email")
  .post(verifyJWT, validateRequiredEmail, resendVerificationEmail);

/* Password Recovery                                                          */

// Forgot password
router
  .route("/forgot-password")
  .post(forgotPasswordLimiter, validateForgotPasswordEmail, forgotPassword);

// Reset password
router
  .route("/reset-password/:token")
  .post(validateResetPassword, resetPassword);

/* Current User / Account                                                     */

// Get currently authenticated user
router.route("/current-user").get(verifyJWT, getCurrentUser);

// Search User by username
router.get("/search", optionalVerifyJWT, validateSearchUsers, searchUsers);

// Change password
router
  .route("/change-password")
  .post(
    verifyJWT,
    isEmailVerified,
    validateChangedPassword,
    validatePasswordChangeFields,
    changePassword
  );

// Change email
router
  .route("/change-email")
  .post(verifyJWT, validateChangeEmail, changeEmail);

// Verify changed email
router
  .route("/verify-changed-email/:token")
  .post(validateEmailChangeToken, verifyEmailChange);

/* Profile                                                                     */

// Update user details
router
  .route("/update-details")
  .patch(verifyJWT, isEmailVerified, validateUserDetails, updateUserDetails);

// Update about/bio
router
  .route("/update-about")
  .patch(verifyJWT, isEmailVerified, validateAbout, updateAbout);

// Update avatar / cover image
router.route("/update-files").patch(
  verifyJWT,
  isEmailVerified,
  upload.fields([
    {
      name: "avatar",
      maxCount: 1,
    },
    {
      name: "coverImage",
      maxCount: 1,
    },
  ]),
  validateUpdateFiles,
  updateFiles
);

// Get user's channel/profile
router
  .route("/c/:username")
  .get(optionalVerifyJWT, validateUsername, getUserChannelProfile);

/* Watch History                                                               */

// Get watch history
router.route("/history").get(verifyJWT, getWatchHistory);

// Remove a specific video from history
router
  .route("/history/clear/:videoId")
  .delete(
    verifyJWT,
    isEmailVerified,
    validateVideoId,
    removeVideoFromWatchHistory
  );

// Clear entire watch history
router
  .route("/history/clear")
  .delete(verifyJWT, isEmailVerified, clearWatchHistory);

export default router;
