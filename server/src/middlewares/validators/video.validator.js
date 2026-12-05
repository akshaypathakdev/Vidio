import mongoose from "mongoose";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { APIError } from "../../utils/APIError.js";
import { runFFprobe } from "../../utils/video-processing/processing-utils/ffprobe.js";

const validatePublishVideo = asyncHandler(async (req, res, next) => {
  const { title } = req.body;
  const videoFile = req.files?.videoFile?.[0];

  // 1. Validate request.
  if (!title?.trim()) {
    throw new APIError(400, "Video title is required!");
  }

  if (!videoFile?.path) {
    throw new APIError(400, "Video File is required!");
  }

  // 2. Validate the uploaded video using FFprobe.
  let metadata;

  try {
    metadata = await runFFprobe(videoFile.path);
  } catch (error) {
    console.error("FFprobe could not read the upload:", error.message);

    throw new APIError(400, "The uploaded file is not a valid video.");
  }

  const videoStream = metadata.streams?.find(
    (stream) => stream.codec_type === "video"
  );

  if (!videoStream?.height) {
    throw new APIError(400, "Unable to determine video dimensions.");
  }

  const duration = Number(metadata.format?.duration);

  if (!Number.isFinite(duration) || duration <= 0) {
    throw new APIError(400, "Unable to determine video duration.");
  }

  req.videoMetadata = metadata;

  next();
});

const validateOptionalUserId = asyncHandler(async (req, res, next) => {
  const { userId } = req.query;

  // Optional owner filter
  if (userId) {
    if (!mongoose.isValidObjectId(userId)) {
      throw new APIError(400, "Invalid user ID");
    }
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

const validateStreamVideoId = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video Id");
  }

  next();
});

const validateStreamTokenVideoId = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id");
  }

  next();
});

const validateVideoUpdate = asyncHandler(async (req, res, next) => {
  const { title, description, tags, isPublished } = req.body;
  const newThumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

  if (
    title === undefined &&
    description === undefined &&
    tags === undefined &&
    isPublished === undefined &&
    !newThumbnailLocalPath
  ) {
    throw new APIError(400, "At least one field must be provided for editing.");
  }

  next();
});

const validateHlsPath = asyncHandler(async (req, res, next) => {
  const { hlsPath } = req.params;

  if (!hlsPath) {
    throw new APIError(400, "hlsPath is required!");
  }

  next();
});

const validateVideoSearch = asyncHandler(async (req, res, next) => {
  const { q } = req.query;

  if (!q?.trim()) {
    throw new APIError(400, "Search query is required!");
  }

  req.videoSearch = { q: q.trim() };

  next();
});

const validateRandomVideoFeed = asyncHandler(async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit) || 20));

  req.videoFeedPagination = { page, limit };

  next();
});

const validateRecordVideoView = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;
  const { sessionId } = req.body;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  if (!sessionId) {
    throw new APIError(400, "Session id is required!");
  }

  next();
});

export {
  validatePublishVideo,
  validateOptionalUserId,
  validateUsername,
  validateVideoId,
  validateStreamVideoId,
  validateStreamTokenVideoId,
  validateVideoUpdate,
  validateHlsPath,
  validateVideoSearch,
  validateRandomVideoFeed,
  validateRecordVideoView,
};
