import { asyncHandler } from "../utils/asyncHandler.js";
import { APIResponse } from "../utils/APIResponse.js";
import { APIError } from "../utils/APIError.js";
import mongoose from "mongoose";
import { options } from "../config/configurations.js";
import {
  registerUser as registerUserService,
  loginUser as loginUserService,
  logoutUser as logoutUserService,
  refreshAccessToken as refreshAccessTokenService,
  verifyEmail as verifyEmailService,
  resendVerificationEmail as resendVerificationEmailService,
  changePassword as changePasswordService,
  forgotPassword as forgotPasswordService,
  resetPassword as resetPasswordService,
  changeEmail as changeEmailService,
  verifyEmailChange as verifyEmailChangeService,
  searchUsers as searchUsersService,
  updateUserAbout as updateUserAboutService,
  updateUserDetails as updateUserDetailsService,
  updateFiles as updateFilesService,
  getUserChannelProfile as getUserChannelProfileService,
  getWatchHistory as getWatchHistoryService,
  clearWatchHistory as clearWatchHistoryService,
  removeVideoFromWatchHistory as removeVideoFromWatchHistoryService,
  generateSocketToken as generateSocketTokenService,
} from "../services/user.service.js";

const registerUser = asyncHandler(async (req, res) => {
  const { fullName, email, username, password } = req.body;

  //console.log("email: ", email);

  if (
    [fullName, email, username, password].some((field) => field?.trim() === "")
  ) {
    throw new APIError(400, "All fields are required!");
  }

  //console.log(req.files);

  const avatarLocalPath = req.files?.avatar?.[0]?.path;
  //const coverImageLocalPath = req.files?.coverImage[0]?.path;

  let coverImageLocalPath;
  if (
    req.files &&
    Array.isArray(req.files.coverImage) &&
    req.files.coverImage.length > 0
  ) {
    coverImageLocalPath = req.files.coverImage[0].path;
  }

  //or const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

  const createdUser = await registerUserService(
    fullName,
    email,
    username,
    password,
    avatarLocalPath,
    coverImageLocalPath
  );

  return res
    .status(201)
    .json(new APIResponse(201, createdUser, "User Registered Successfully!"));
});

const loginUser = asyncHandler(async (req, res) => {
  const { username, email, password, rememberMe } = req.body;

  const { loggedinUser, accessToken, refreshToken } = await loginUserService(
    username,
    email,
    password,
    rememberMe
  );

  const refreshTokenOptions = {
    ...options,
    maxAge: rememberMe
      ? 10 * 24 * 60 * 60 * 1000 // 10 days
      : 1 * 24 * 60 * 60 * 1000, // 1 day
  };
  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, refreshTokenOptions)
    .json(
      new APIResponse(
        200,
        {
          user: loggedinUser,
          accessToken,
          refreshToken,
        },
        "User logged in successfully"
      )
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  await logoutUserService(req.user._id);

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new APIResponse(200, {}, "User logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken =
    req.cookies?.refreshToken || req.body?.refreshToken;

  if (!incomingRefreshToken) {
    throw new APIError(401, "Unauthorized request");
  }

  const { accessToken, refreshToken, rememberMe } =
    await refreshAccessTokenService(incomingRefreshToken);

  const refreshTokenOptions = {
    ...options,
    maxAge: rememberMe ? 10 * 24 * 60 * 60 * 1000 : 1 * 24 * 60 * 60 * 1000,
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, refreshTokenOptions)
    .json(
      new APIResponse(
        200,
        {
          accessToken,
          refreshToken,
        },
        "Access token refreshed successfully"
      )
    );
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;

  // console.log("VERIFY EMAIL REQUEST:", req.params.token);

  if (!token) {
    throw new APIError(400, "Verification token is required");
  }

  await verifyEmailService(token);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Email verified successfully!"));
});

const resendVerificationEmail = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    throw new APIError(400, "Email is required");
  }

  await resendVerificationEmailService(email);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Verification email sent successfully!"));
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new APIError(400, "Current password and new password are required");
  }

  await changePasswordService(req.user._id, currentPassword, newPassword);

  return res
    .status(200)
    .json(new APIResponse(200, {}, "Password changed successfully"));
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    throw new APIError(400, "Email is required!");
  }

  await forgotPasswordService(email);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        {},
        "If an account exists with this email, a password reset link has been sent."
      )
    );
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { newPassword, confirmPassword } = req.body;

  if (!token) {
    throw new APIError(400, "Reset token is required!");
  }

  if (!newPassword || !confirmPassword) {
    throw new APIError(400, "All fields are mandatory!");
  }

  if (newPassword !== confirmPassword) {
    throw new APIError(
      400,
      "Confirm password must be same as the new password"
    );
  }

  await resetPasswordService(token, newPassword);

  // Clear authentication cookies
  res.clearCookie("accessToken", options).clearCookie("refreshToken", options);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        {},
        "Password reset successfully! You have been logged out from all devices."
      )
    );
});

const changeEmail = asyncHandler(async (req, res) => {
  const { currentEmail, newEmail } = req.body;

  if (!currentEmail || !newEmail) {
    throw new APIError(400, "Current email and new email are required");
  }

  const normalizedCurrentEmail = currentEmail.trim().toLowerCase();

  const normalizedNewEmail = newEmail.trim().toLowerCase();

  if (normalizedCurrentEmail === normalizedNewEmail) {
    throw new APIError(
      400,
      "New email must be different from your current email"
    );
  }

  await changeEmailService(
    req.user._id,
    normalizedCurrentEmail,
    normalizedNewEmail
  );

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        {},
        "Verification email sent to your new email address"
      )
    );
});

const verifyEmailChange = asyncHandler(async (req, res) => {
  const { token } = req.params;

  if (!token) {
    throw new APIError(400, "Email verification token is required");
  }

  await verifyEmailChangeService(token);

  return res
    .status(200)
    .json(new APIResponse(200, {}, "Email address changed successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new APIResponse(200, req.user, "User fetched successfully"));
});

const searchUsers = asyncHandler(async (req, res) => {
  let { q, page = 1, limit = 10 } = req.query;

  if (!q?.trim() || q.trim().length < 2) {
    throw new APIError(400, "Search query must contain at least 2 characters.");
  }

  q = q.trim();

  const parsedPage = Number.parseInt(page, 10);
  const parsedLimit = Number.parseInt(limit, 10);

  page = Number.isNaN(parsedPage) ? 1 : Math.max(parsedPage, 1);
  limit = Number.isNaN(parsedLimit)
    ? 10
    : Math.min(Math.max(parsedLimit, 1), 20);

  const userId = req.user?._id;

  const result = await searchUsersService(q, userId, page, limit);

  return res
    .status(200)
    .json(new APIResponse(200, result, "Users searched successfully."));
});

const updateAbout = asyncHandler(async (req, res) => {
  const { about } = req.body;

  if (about === undefined) {
    throw new APIError(400, "About field is required");
  }

  const trimmedAbout = about.trim();

  if (trimmedAbout.length > 500) {
    throw new APIError(400, "About cannot exceed 500 characters");
  }

  const user = await updateUserAboutService(req.user._id, trimmedAbout);

  return res
    .status(200)
    .json(new APIResponse(200, user, "About updated successfully"));
});

const updateUserDetails = asyncHandler(async (req, res) => {
  const { username, fullName } = req.body;

  if (!username && !email && !fullName) {
    throw new APIError(400, "At least one field is required!");
  }

  const user = await updateUserDetailsService(
    req.user?._id,
    username,
    fullName
  );

  return res
    .status(200)
    .json(new APIResponse(200, user, "Account details updated successfully"));
});

const updateFiles = asyncHandler(async (req, res) => {
  if (!req.files) throw new APIError(400, "Files are missing");

  const avatarLocalPath = req.files?.avatar?.[0]?.path;
  const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

  if (!(avatarLocalPath || coverImageLocalPath)) {
    throw new APIError(400, "At least one file is required!");
  }

  const user = await updateFilesService(
    req.user._id,
    avatarLocalPath,
    coverImageLocalPath
  );

  return res
    .status(200)
    .json(new APIResponse(200, user, "File(s) updated successfully!"));
});

const getUserChannelProfile = asyncHandler(async (req, res) => {
  const { username } = req.params;

  if (!username?.trim()) {
    throw new APIError(400, "username is missing");
  }

  const channel = await getUserChannelProfileService(username, req.user?._id);

  return res
    .status(200)
    .json(new APIResponse(200, channel, "User channel fetched successfully"));
});

const getWatchHistory = asyncHandler(async (req, res) => {
  const user = await getWatchHistoryService(req.user._id);

  return res
    .status(200)
    .json(new APIResponse(200, user, "Watch history fetched successfully"));
});

const clearWatchHistory = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    throw new APIError(401, "Unauthorized request!");
  }

  await clearWatchHistoryService(req.user._id);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Watch history cleared successfully"));
});

const removeVideoFromWatchHistory = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  await removeVideoFromWatchHistoryService(req.user._id, videoId);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        null,
        "Video removed from watch history successfully"
      )
    );
});

const generateSocketToken = asyncHandler(async (req, res) => {
  const token = generateSocketTokenService(req.user._id);

  return res
    .status(200)
    .json(new APIResponse(200, { token }, "Socket token generated"));
});

export {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  changePassword,
  verifyEmail,
  updateAbout,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  updateUserDetails,
  getCurrentUser,
  searchUsers,
  updateFiles,
  getUserChannelProfile,
  getWatchHistory,
  clearWatchHistory,
  removeVideoFromWatchHistory,
  changeEmail,
  verifyEmailChange,
  generateSocketToken,
};
