import { APIError } from "../../utils/APIError.js";
import { deleteLocalFiles } from "../../utils/fileCleanup.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import mongoose from "mongoose";

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const isValidUsername = (username) => {
  return /^[a-zA-Z0-9_.]{3,20}$/.test(username);
};

const isValidPassword = (password) => {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password)
  );
};

const isValidPhone = (phone) => {
  return /^[0-9]{10}$/.test(phone);
};

const isValidFullName = (fullName) => {
  return /^[a-zA-Z\s]{2,50}$/.test(fullName.trim());
};

const validateRegisterUser = asyncHandler(async (req, res, next) => {
  const { fullName, email, username, password } = req.body;

  if (!isValidFullName(fullName)) {
    await deleteLocalFiles(req.files);
    throw new APIError(400, "Invalid full name");
  }

  if (!isValidEmail(email)) {
    await deleteLocalFiles(req.files);
    throw new APIError(400, "Invalid email");
  }

  if (!isValidUsername(username)) {
    await deleteLocalFiles(req.files);
    throw new APIError(
      400,
      "Username must be 3-20 characters and contain only letters, numbers, underscores and dots"
    );
  }

  // if (!isValidPhone(phone)) {
  //   await deleteLocalFiles(req.files);
  //   throw new APIError(400, "Invalid phone number");
  // }

  if (!isValidPassword(password)) {
    await deleteLocalFiles(req.files);
    throw new APIError(
      400,
      "Password must be at least 8 characters and contain uppercase, lowercase, and a number"
    );
  }

  next();
});

const validateRegisterRequiredFields = asyncHandler(async (req, res, next) => {
  const { fullName, email, username, password } = req.body;

  if (
    [fullName, email, username, password].some((field) => field?.trim() === "")
  ) {
    throw new APIError(400, "All fields are required!");
  }

  next();
});

const validateLoginUser = asyncHandler(async (req, res, next) => {
  const { username, email } = req.body;

  if (!username && !email) {
    throw new APIError(400, "Username or email is required");
  }

  if (username && !isValidUsername(username.trim())) {
    throw new APIError(400, "Invalid username");
  }

  if (email && !isValidEmail(email.trim())) {
    throw new APIError(400, "Invalid email");
  }

  next();
});

const validateChangedPassword = asyncHandler(async (req, res, next) => {
  const { newPassword } = req.body;

  if (!isValidPassword(newPassword)) {
      throw new APIError(
        400,
        "New password must be at least 8 characters and contain uppercase, lowercase, and a number"
      );
    }

    next();
});

const validateVerificationToken = asyncHandler(async (req, res, next) => {
  const { token } = req.params;

  if (!token) {
    throw new APIError(400, "Verification token is required");
  }

  next();
});

const validateRequiredEmail = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    throw new APIError(400, "Email is required");
  }

  next();
});

const validateForgotPasswordEmail = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    throw new APIError(400, "Email is required!");
  }

  next();
});

const validatePasswordChangeFields = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new APIError(400, "Current password and new password are required");
  }

  next();
});

const validateResetPassword = asyncHandler(async (req, res, next) => {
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

  next();
});

const validateChangeEmail = asyncHandler(async (req, res, next) => {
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

  next();
});

const validateEmailChangeToken = asyncHandler(async (req, res, next) => {
  const { token } = req.params;

  if (!token) {
    throw new APIError(400, "Email verification token is required");
  }

  next();
});

const validateSearchUsers = asyncHandler(async (req, res, next) => {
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

  req.userSearch = { q, page, limit };

  next();
});

const validateAbout = asyncHandler(async (req, res, next) => {
  const { about } = req.body;

  if (about === undefined) {
    throw new APIError(400, "About field is required");
  }

  const trimmedAbout = about.trim();

  if (trimmedAbout.length > 500) {
    throw new APIError(400, "About cannot exceed 500 characters");
  }

  next();
});

const validateUserDetails = asyncHandler(async (req, res, next) => {
  const { username, fullName } = req.body;

  if (!username && !email && !fullName) {
    throw new APIError(400, "At least one field is required!");
  }

  next();
});

const validateUpdateFiles = asyncHandler(async (req, res, next) => {
  if (!req.files) throw new APIError(400, "Files are missing");

  const avatarLocalPath = req.files?.avatar?.[0]?.path;
  const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

  if (!(avatarLocalPath || coverImageLocalPath)) {
    throw new APIError(400, "At least one file is required!");
  }

  next();
});

const validateUsername = asyncHandler(async (req, res, next) => {
  const { username } = req.params;

  if (!username?.trim()) {
    throw new APIError(400, "username is missing");
  }

  next();
});

const validateVideoId = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  next();
});

export {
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
};

export {isValidEmail, isValidFullName, isValidPassword, isValidPhone, isValidUsername};
