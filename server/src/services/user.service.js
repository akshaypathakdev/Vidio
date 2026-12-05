import jwt from "jsonwebtoken";
import crypto from "crypto";
import { APIError } from "../utils/APIError.js";
import { generateVerificationToken } from "../utils/emailVerification.js";
import {
  uploadOnCloudinary,
  deleteFromCloudinary,
} from "./cloudinary.service.js";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendEmailChangeVerificationEmail,
} from "./email.service.js";
import {
  findUser,
  createUser,
  findUserById,
  findUserWithoutSecrets,
  clearRefreshToken,
  saveUser,
  searchUsers as searchUsersRepository,
  updateUserAbout as updateUserAboutRepository,
  updateUserDetails as updateUserDetailsRepository,
  updateUserFiles,
  getUserChannelProfile as getUserChannelProfileRepository,
  getWatchHistory as getWatchHistoryRepository,
  clearWatchHistory as clearWatchHistoryRepository,
  removeVideoFromWatchHistory as removeVideoFromWatchHistoryRepository,
} from "../repositories/user.repository.js";

const registerUser = async (
  fullName,
  email,
  username,
  password,
  avatarLocalPath,
  coverImageLocalPath
) => {
  const formattedFullName =
    fullName.charAt(0).toUpperCase() + fullName.slice(1).toLowerCase();
  const existedUser = await findUser({
    $or: [{ username }, { email }],
  });

  if (existedUser) {
    throw new APIError(409, "User with email or username already exists");
  }

  // if (!avatarLocalPath) {
  //   throw new APIError(400, "Avatar file is required!");
  // }

  const [avatar, coverImage] = await Promise.all([
    uploadOnCloudinary(avatarLocalPath),
    uploadOnCloudinary(coverImageLocalPath),
  ]);

  // if (!avatar) {
  //   throw new APIError(400, "Avatar file is required!");
  // }

  const { token, hashedToken, tokenExpires } = generateVerificationToken();

  const user = await createUser({
    fullName: formattedFullName,
    avatar: avatar?.url || "",
    coverImage: coverImage?.url || "",
    email,
    password,
    username: username.toLowerCase(),

    emailVerificationToken: hashedToken,
    emailVerificationTokenExpires: tokenExpires,
  });

  await sendVerificationEmail(email, token);

  const createdUser = await findUserWithoutSecrets(user._id);

  if (!createdUser) {
    throw new APIError(500, "Something went wrong while registring the user");
  }

  return createdUser;
};

const generateAccessAndRefreshToken = async (userId, rememberMe) => {
  try {
    const user = await findUserById(userId);

    if (!user) {
      throw new APIError(404, "User not found");
    }

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken(rememberMe);

    user.refreshToken = refreshToken;

    await saveUser(user, { validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (err) {
    throw new APIError(
      500,
      "Something went wrong while generating access and refresh tokens"
    );
  }
};

const loginUser = async (username, email, password, rememberMe) => {
  const user = await findUser({
    $or: [
      // Only add the username condition if a username was provided
      ...(username ? [{ username }] : []),

      // Only add the email condition if an email was provided
      ...(email ? [{ email }] : []),
    ],
  });

  if (!user) {
    throw new APIError(404, "User does not exist");
  }

  const isPasswordValid = await user.isPasswordCorrect(password);

  if (!isPasswordValid) {
    throw new APIError(404, "Invalid password");
  }

  // if (!user.isEmailVerified) {
  //   throw new APIError(403, "Please verify your email before logging in");
  // }

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
    user._id,
    rememberMe
  );

  const loggedinUser = await findUserWithoutSecrets(user._id);

  return { loggedinUser, accessToken, refreshToken };
};

const logoutUser = (userId) => clearRefreshToken(userId);

const refreshAccessToken = async (incomingRefreshToken) => {
  let decodedToken;

  try {
    decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new APIError(401, "Refresh token expired");
    }

    if (error.name === "JsonWebTokenError") {
      throw new APIError(401, "Invalid refresh token");
    }

    throw error;
  }

  const user = await findUserById(decodedToken?._id);

  if (!user) {
    throw new APIError(401, "Invalid refresh token");
  }

  if (decodedToken.sessionVersion !== user.sessionVersion) {
    throw new APIError(401, "Session expired. Please login again.");
  }

  if (incomingRefreshToken !== user.refreshToken) {
    throw new APIError(401, "Refresh token is expired or used");
  }

  const rememberMe = decodedToken.rememberMe;

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
    user._id,
    rememberMe
  );

  return { accessToken, refreshToken, rememberMe };
};

const verifyEmail = async (token) => {
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await findUser({
    emailVerificationToken: hashedToken,
    emailVerificationTokenExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new APIError(400, "Invalid or expired verification token");
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = null;
  user.emailVerificationTokenExpires = null;

  await saveUser(user);
};

const resendVerificationEmail = async (email) => {
  const user = await findUser({ email });

  if (!user) {
    throw new APIError(404, "User not found");
  }

  if (user.isEmailVerified) {
    throw new APIError(400, "Email is already verified");
  }

  const { token, hashedToken, tokenExpires } = generateVerificationToken();

  user.emailVerificationToken = hashedToken;
  user.emailVerificationTokenExpires = tokenExpires;

  await saveUser(user);

  await sendVerificationEmail(user.email, token);
};

const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await findUserById(userId);

  if (!user) {
    throw new APIError(404, "User not found");
  }

  const isPasswordCorrect = await user.isPasswordCorrect(currentPassword);

  if (!isPasswordCorrect) {
    throw new APIError(400, "Current password is incorrect");
  }

  user.password = newPassword;

  await saveUser(user);
};

const forgotPassword = async (email) => {
  // Validate email
  const normalizedEmail = email.toLowerCase().trim();

  // Find user
  const user = await findUser({
    email: normalizedEmail,
  });

  /*
   * Don't reveal whether an account exists
   * with the provided email address.
   */
  if (!user) {
    return;
  }

  // Generate a secure random reset token
  const resetToken = crypto.randomBytes(32).toString("hex");

  // Hash the token before storing it in the database
  const hashedToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // Store hashed token
  user.forgotPasswordToken = hashedToken;

  // Token expires after 15 minutes
  user.forgotPasswordTokenExpires = new Date(Date.now() + 15 * 60 * 1000);

  await saveUser(user, {
    validateBeforeSave: false,
  });

  // Send password reset email
  await sendPasswordResetEmail(user.email, resetToken);
};

const resetPassword = async (token, newPassword) => {
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await findUser({
    forgotPasswordToken: hashedToken,
    forgotPasswordTokenExpires: {
      $gt: new Date(),
    },
  });

  if (!user) {
    throw new APIError(400, "Invalid or expired password reset token!");
  }

  // Change password
  user.password = newPassword;

  // Invalidate password reset token
  user.forgotPasswordToken = null;
  user.forgotPasswordTokenExpires = null;

  // Invalidate ALL existing access tokens
  user.sessionVersion += 1;

  // Invalidate refresh token
  user.refreshToken = null;

  await saveUser(user);
};

const changeEmail = async (
  userId,
  normalizedCurrentEmail,
  normalizedNewEmail
) => {
  const user = await findUserById(userId);

  if (!user) {
    throw new APIError(404, "User not found");
  }

  if (user.email !== normalizedCurrentEmail) {
    throw new APIError(400, "Current email is incorrect");
  }

  const existingUser = await findUser({
    email: normalizedNewEmail,
  });

  if (existingUser) {
    throw new APIError(
      409,
      "This email is already associated with another account"
    );
  }

  const verificationToken = crypto.randomBytes(32).toString("hex");

  const hashedToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");

  user.pendingEmail = normalizedNewEmail;

  user.emailVerificationToken = hashedToken;

  user.emailVerificationTokenExpires = new Date(Date.now() + 30 * 60 * 1000);

  await saveUser(user, {
    validateBeforeSave: false,
  });

  await sendEmailChangeVerificationEmail(normalizedNewEmail, verificationToken);
};

const verifyEmailChange = async (token) => {
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await findUser({
    emailVerificationToken: hashedToken,
    emailVerificationTokenExpires: {
      $gt: new Date(),
    },
  });

  if (!user) {
    throw new APIError(400, "Invalid or expired email verification link");
  }

  if (!user.pendingEmail) {
    throw new APIError(400, "No pending email change found");
  }

  const existingUser = await findUser({
    email: user.pendingEmail,
    _id: { $ne: user._id },
  });

  if (existingUser) {
    throw new APIError(
      409,
      "This email is already associated with another account"
    );
  }

  user.email = user.pendingEmail;

  user.pendingEmail = null;

  user.emailVerificationToken = null;

  user.emailVerificationTokenExpires = null;

  user.isEmailVerified = true;

  // Invalidate existing access and refresh tokens
  user.sessionVersion += 1;

  await saveUser(user);
};

const searchUsers = (query, userId, page, limit) => {
  // Escape regex special characters.
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const searchRegex = new RegExp(escapedQuery, "i");

  return searchUsersRepository(searchRegex, userId, page, limit);
};

const updateUserAbout = async (userId, about) => {
  const user = await updateUserAboutRepository(userId, about);

  if (!user) {
    throw new APIError(404, "User not found");
  }

  return user;
};

const updateUserDetails = async (userId, username, fullName) => {
  const updateFields = {};

  if (fullName) updateFields.fullName = fullName.trim();

  if (username) {
    const normalizedUsername = username.trim().toLowerCase();

    const existingUser = await findUser({
      username: normalizedUsername,
      _id: { $ne: userId },
    });

    if (existingUser) {
      throw new APIError(400, "Username already exists");
    }

    updateFields.username = normalizedUsername;
  }

  return updateUserDetailsRepository(userId, updateFields);
};

const updateFiles = async (userId, avatarLocalPath, coverImageLocalPath) => {
  // Upload avatar + cover image concurrently instead of one after another.
  const [avatar, coverImage] = await Promise.all([
    avatarLocalPath
      ? uploadOnCloudinary(avatarLocalPath)
      : Promise.resolve(null),
    coverImageLocalPath
      ? uploadOnCloudinary(coverImageLocalPath)
      : Promise.resolve(null),
  ]);

  if (avatarLocalPath && !avatar?.url) {
    // !avatar?.url because if uploadOnCloudinary() returns null, then avatar.url throws:
    // "Cannot read properties of null"
    throw new APIError(400, "Error while uploading on avatar");
  }

  if (coverImageLocalPath && !coverImage?.url) {
    throw new APIError(500, "Error while uploading on cover image");
  }

  const updateFields = {};
  if (avatar?.url) updateFields.avatar = avatar.url;
  if (coverImage?.url) updateFields.coverImage = coverImage.url;

  // Single DB round trip: get the pre-update doc (for old asset URLs) AND
  // apply the update at the same time.
  const oldUser = await updateUserFiles(userId, updateFields);

  if (!oldUser) {
    throw new APIError(404, "User not found");
  }

  const oldAvatar = oldUser.avatar;
  const oldCoverImg = oldUser.coverImage;

  // Fetch the fresh doc to return to the client.
  const user = await findUserWithoutSecrets(userId);

  if (!user) {
    throw new APIError(404, "User not found");
  }

  // Clean up old Cloudinary assets in the background — don't block the
  // response on this, and don't fail an otherwise-successful update just
  // because stale-asset cleanup had a hiccup.
  const cleanupTasks = [];

  if (avatarLocalPath && oldAvatar) {
    cleanupTasks.push(deleteFromCloudinary(oldAvatar));
  }

  if (coverImageLocalPath && oldCoverImg) {
    cleanupTasks.push(deleteFromCloudinary(oldCoverImg));
  }

  if (cleanupTasks.length) {
    Promise.all(cleanupTasks).catch((err) => {
      console.error("Failed to delete old Cloudinary asset(s):", err.message);
    });
  }

  return user;
};

const getUserChannelProfile = async (username, userId) => {
  const channel = await getUserChannelProfileRepository(username, userId);

  if (!channel?.length) {
    throw new APIError(404, "channel does not exists");
  }

  return channel[0];
};

const getWatchHistory = (userId) => getWatchHistoryRepository(userId);

const clearWatchHistory = async (userId) => {
  const user = await clearWatchHistoryRepository(userId);

  if (!user) {
    throw new APIError(404, "User not found!");
  }
};

const removeVideoFromWatchHistory = async (userId, videoId) => {
  const user = await removeVideoFromWatchHistoryRepository(userId, videoId);

  if (!user) {
    throw new APIError(404, "User not found!");
  }
};

const generateSocketToken = (userId) =>
  jwt.sign(
    {
      _id: userId,
      tokenType: "socket",
    },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "2m" }
  );

export {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  verifyEmail,
  resendVerificationEmail,
  changePassword,
  forgotPassword,
  resetPassword,
  changeEmail,
  verifyEmailChange,
  searchUsers,
  updateUserAbout,
  updateUserDetails,
  updateFiles,
  getUserChannelProfile,
  getWatchHistory,
  clearWatchHistory,
  removeVideoFromWatchHistory,
  generateSocketToken,
};
