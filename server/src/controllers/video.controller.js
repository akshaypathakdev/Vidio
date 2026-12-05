import mongoose from "mongoose";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { videoProcessingQueue } from "../queues/video.queue.js";
import {
  uploadOnCloudinary,
  deleteFromCloudinary,
} from "../services/cloudinary.service.js";
import {
  uploadFileToB2,
  deleteOriginalVideoFromB2,
  deleteVideoDirectoryFromB2,
  getFileFromB2,
} from "../services/b2.service.js";
import { runFFprobe } from "../utils/video-processing/processing-utils/ffprobe.js";
import { getSupportedQualities } from "../utils/video-processing/processing-utils/qualityConfig.js";
import { generateStreamToken } from "../utils/streamToken.js";
import { MAX_VIDEO_DURATION_SECONDS } from "../utils/video-processing/processing-utils/config.js";
import { cleanupUploadedFiles } from "../utils/video-processing/processing-utils/cleanup.js";
import {
  createVideo,
  deleteVideoById,
  getAllVideos as getAllVideosRepository,
  getMyVideos as getMyVideosRepository,
  findUserByUsername,
  getVideosByUsername as getVideosByUsernameRepository,
  findVideoById,
  addVideoToWatchHistory,
  moveVideoToWatchHistoryEnd,
  getVideoById as getVideoByIdRepository,
  findOwnedVideo,
  saveVideo,
  deleteVideo as deleteVideoRepository,
  searchVideos as searchVideosRepository,
  saveSearchHistory,
  findVideoView,
  createVideoView,
  incrementVideoViews,
  getRandomVideoFeed as getRandomVideoFeedRepository,
} from "../repositories/video.repository.js";

const publishAVideo = asyncHandler(async (req, res) => {
  const { title, description = "", tags = [] } = req.body;

  const videoFile = req.files?.videoFile?.[0];
  const videoFileLocalPath = videoFile?.path;
  const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

  const userId = req.user?._id;

  const videoId = crypto.randomUUID();

  let video;
  let originalKey;

  try {
    // 1. Validate request.
    if (!title?.trim()) {
      throw new APIError(400, "Video title is required!");
    }

    if (!videoFileLocalPath) {
      throw new APIError(400, "Video File is required!");
    }

    if (!userId) {
      throw new APIError(401, "Unauthorized Request!");
    }

    // 2. Validate the uploaded video using FFprobe.
    let metadata;

    try {
      metadata = await runFFprobe(videoFileLocalPath);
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

    if (duration > MAX_VIDEO_DURATION_SECONDS) {
      throw new APIError(
        400,
        `Video is too long. Maximum duration is ${Math.floor(
          MAX_VIDEO_DURATION_SECONDS / 60
        )} minutes.`
      );
    }

    // 3. Determine supported qualities.
    const supportedQualities = getSupportedQualities(videoStream.height);

    if (!supportedQualities.length) {
      throw new APIError(400, "No supported video qualities found.");
    }

    const qualities = supportedQualities.map((quality) => ({
      quality,
      status: "pending",
    }));

    // 4. Determine a safe file extension.
    const suppliedExtension = path
      .extname(videoFile.originalname || "")
      .toLowerCase();

    const extension = /^\.[a-z0-9]{1,10}$/.test(suppliedExtension)
      ? suppliedExtension
      : ".mp4";

    // // 5. Upload the original video to B2.
    originalKey = `originals/${videoId}/original${extension}`;

    await uploadFileToB2(videoFileLocalPath, originalKey);

    // 6. Create the video document.
    video = await createVideo({
      title: title.trim(),
      description,
      tags,
      owner: userId,
      duration,
      processingStatus: "processing",
      isPublished: false,
    });

    // 7. Queue the video-processing job.
    await videoProcessingQueue.add(
      "process-video",
      {
        videoId,
        originalVideoPath: videoFileLocalPath,
        mongoVideoId: video._id.toString(),
        originalKey,
        thumbnailLocalPath,
        username: req.user.username,

        // Temporarily retained for compatibility with the current worker.
        userId: userId.toString(),
        duration,

        qualities,
      },
      {
        removeOnComplete: true,
        removeOnFail: false,
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 30000,
        },
      }
    );
  } catch (error) {
    console.error("Failed to upload video or queue processing:", error);

    // Remove the database record if it was created.
    if (video) {
      await deleteVideoById(video._id).catch((cleanupError) => {
        console.error("Failed to remove video record:", cleanupError.message);
      });
    }

    //Remove the original from B2 if it was uploaded.
    if (originalKey) {
      await deleteOriginalVideoFromB2(originalKey).catch((cleanupError) => {
        console.error(
          "Failed to remove original from B2:",
          cleanupError.message
        );
      });
    }

    // Clean up all local uploads.
    //await cleanupUploadedFiles(videoFileLocalPath, thumbnailLocalPath);

    // Preserve validation and authorization errors.
    if (error instanceof APIError) {
      throw error;
    }

    throw new APIError(
      503,
      "Video upload or processing setup failed. Please try again."
    );
  }

  // 8. The original is safely stored in B2 and the job is queued.
  // The worker only needs the local thumbnail at this point.
  //await cleanupUploadedFiles(videoFileLocalPath);

  return res
    .status(201)
    .json(
      new APIResponse(201, video, "Video uploaded and processing started!")
    );
});

const getAllVideos = asyncHandler(async (req, res) => {
  let {
    page = 1,
    limit = 10,
    query,
    sortBy = "createdAt",
    sortType = "desc",
    userId,
  } = req.query;

  // Optional owner filter
  if (userId) {
    if (!mongoose.isValidObjectId(userId)) {
      throw new APIError(400, "Invalid user ID");
    }
  }

  const result = await getAllVideosRepository(
    query,
    sortBy,
    sortType,
    userId,
    page,
    limit
  );

  return res
    .status(200)
    .json(new APIResponse(200, result, "Videos fetched successfully!"));
});

const getMyVideos = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    query,
    sortBy = "createdAt",
    sortType = "desc",
  } = req.query;

  const result = await getMyVideosRepository(
    req.user._id,
    query,
    sortBy,
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(new APIResponse(200, result, "Your videos fetched successfully!"));
});

const getVideosByUsername = asyncHandler(async (req, res) => {
  const { username } = req.params;
  if (!username?.trim()) {
    throw new APIError(400, "username is missing");
  }
  let {
    page = 1,
    limit = 10,
    query,
    sortBy = "createdAt",
    sortType = "desc",
  } = req.query;
  /* * Find the user by username first. */ const user =
    await findUserByUsername(username);
  if (!user) {
    throw new APIError(404, "Channel does not exist");
  }
  const result = await getVideosByUsernameRepository(
    user._id,
    query,
    sortBy,
    sortType,
    page,
    limit
  );
  return res
    .status(200)
    .json(new APIResponse(200, result, "Channel videos fetched successfully!"));
});

const getVideoById = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  const userId = req.user?._id
    ? new mongoose.Types.ObjectId(req.user._id)
    : null;

  const videoObjectId = new mongoose.Types.ObjectId(videoId);

  const video = await findVideoById(videoObjectId);

  if (!video || !video.isPublished || video.processingStatus !== "ready") {
    throw new APIError(404, "Video not found!");
  }

  /*
   * Update watch history
   *
   * If the video already exists:
   * 1. Remove the old entry.
   * 2. Add it again with the current timestamp.
   *
   * This guarantees that one video can only
   * appear once in watch history.
   */
  if (req.user?._id) {
    await addVideoToWatchHistory(req.user._id, videoObjectId);

    await moveVideoToWatchHistoryEnd(req.user._id, videoObjectId);
  }

  const aggregatedArrayOfVideo = await getVideoByIdRepository(
    videoObjectId,
    userId
  );

  if (!aggregatedArrayOfVideo?.length) {
    throw new APIError(404, "Video dataset error");
  }

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        aggregatedArrayOfVideo[0],
        "Video Received Successfully!"
      )
    );
});

const updateVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  const video = await findOwnedVideo(videoId, req.user._id);

  if (!video) {
    throw new APIError(404, "Video not found or access denied!");
  }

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

  const oldThumbnail = video.thumbnail;

  if (title !== undefined) {
    video.title = title;
  }

  if (description !== undefined) {
    video.description = description;
  }

  if (tags !== undefined) {
    video.tags = tags;
  }

  if (isPublished !== undefined) {
    video.isPublished = isPublished;
  }

  if (newThumbnailLocalPath) {
    const newThumbnail = await uploadOnCloudinary(newThumbnailLocalPath);

    if (!newThumbnail?.url) {
      throw new APIError(500, "Error while uploading new thumbnail!");
    }

    video.thumbnail = newThumbnail.url;
  }

  await saveVideo(video);

  if (newThumbnailLocalPath && oldThumbnail) {
    try {
      await deleteFromCloudinary(oldThumbnail);
    } catch (err) {
      throw new APIError(500, err.message);
    }
  }

  return res
    .status(200)
    .json(new APIResponse(200, video, "Video updated successfully!"));
});

const deleteVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  const video = await findOwnedVideo(videoId, req.user._id);

  if (!video) {
    throw new APIError(404, "Video not found or access denied!");
  }

  const videoFilePath = video.videoFile;
  const thumbnailPath = video.thumbnail;

  if (videoFilePath) {
    const parts = videoFilePath.split("/");
    const videoId = parts[1];

    try {
      await deleteVideoDirectoryFromB2(videoId);
    } catch (err) {
      throw new APIError(500, err.message);
    }
  }

  if (thumbnailPath) {
    try {
      await deleteFromCloudinary(thumbnailPath);
    } catch (err) {
      throw new APIError(500, err.message);
    }
  }

  await deleteVideoRepository(video);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Video deleted successfully!"));
});

const togglePublishStatus = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id!");
  }

  const video = await findOwnedVideo(videoId, req.user._id);

  if (!video) {
    throw new APIError(404, "Video not found or access denied!");
  }

  video.isPublished = !video.isPublished;
  await saveVideo(video);

  return res
    .status(200)
    .json(new APIResponse(200, video, "Publish status updated successfully!"));
});

const streamVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video Id");
  }

  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found");
  }

  const key = video.videoFile;

  try {
    const response = await getFileFromB2(key);

    if (!response?.Body) {
      throw new Error("B2 returned no response body");
    }

    res.type("application/vnd.apple.mpegurl");

    response.Body.on("error", (error) => {
      console.error("B2 stream error:", error);

      if (!res.headersSent) {
        res.status(500).end();
      } else {
        res.destroy(error);
      }
    });

    response.Body.pipe(res);
  } catch (error) {
    throw error;
  }
});

const streamHLSFile = asyncHandler(async (req, res) => {
  const { hlsPath } = req.params;
  //hlsPath: [ '37285b97-6bd8-4b55-9b8e-9dd786371785', '144p', 'playlist.m3u8' ]
  // console.log("HLS params:", req.params);
  // console.log("Stream token:", req.stream);
  // console.log("B2 key:", `videos/${hlsPath.join("/")}`);

  if (!hlsPath) {
    throw new APIError(400, "hlsPath is required!");
  }

  const { processingId } = req.stream;

  if (processingId !== hlsPath[0]) {
    throw new APIError(403, "You are not allowed to access this video");
  }

  const key = `videos/${hlsPath.join("/")}`; //join the hlsPath array element

  // console.log("hlsPath:", hlsPath);
  // console.log("B2 key:", key);
  const response = await getFileFromB2(key);

  const fileName = hlsPath[hlsPath.length - 1];

  if (fileName.endsWith(".m3u8")) {
    res.type("application/vnd.apple.mpegurl");
  } else if (fileName.endsWith(".ts")) {
    res.type("video/mp2t");
  } else {
    res.type("application/octet-stream");
  }

  response.Body.on("error", (error) => {
    console.error("HLS stream error:", error);

    if (!res.headersSent) {
      //if we haven't started sending the response yet send a 500.
      res.status(500).end();
    } else {
      //if we've already started streaming
      //we can't change the HTTP status
      //so we terminate the response connection.
      res.destroy(error);
    }
  });

  response.Body.pipe(res);
});

const createStreamToken = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new APIError(400, "Video id is required!");
  }

  if (!mongoose.isValidObjectId(videoId)) {
    throw new APIError(400, "Invalid video id");
  }

  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found");
  }

  // Public videos can be watched anonymously.
  // Unpublished videos are accessible only to their owners.
  if (!video.isPublished) {
    if (!req.user || !video.owner.equals(req.user._id)) {
      throw new APIError(403, "You are not allowed to watch this video");
    }
  }

  const processingId = video.videoFile.split("/")[1];

  const token = generateStreamToken({
    userId: req.user?._id.toString() || null,
    videoId,
    processingId,
  });

  return res
    .status(200)
    .json(
      new APIResponse(200, { token }, "Stream token generated successfully")
    );
});

const searchVideos = asyncHandler(async (req, res) => {
  let { q, page = 1, limit = 10 } = req.query;

  if (!q?.trim()) {
    throw new APIError(400, "Search query is required!");
  }

  q = q.trim();

  const result = await searchVideosRepository(q, page, limit);

  // Record search history only for authenticated users
  if (req.user?._id) {
    await saveSearchHistory(req.user._id, q);
  }

  return res
    .status(200)
    .json(new APIResponse(200, result, "Search results fetched successfully!"));
});

const recordVideoView = asyncHandler(async (req, res) => {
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

  const videoObjectId = new mongoose.Types.ObjectId(videoId);
  const viewerId = req.user?._id || null;

  const viewerKey = viewerId ? viewerId.toString() : `anonymous:${sessionId}`;

  const video = await findVideoById(videoObjectId);

  if (!video) {
    throw new APIError(404, "Video not found!");
  }

  const existingView = await findVideoView(videoObjectId, viewerKey, sessionId);

  if (existingView) {
    return res.status(200).json(
      new APIResponse(
        200,
        {
          counted: false,
          views: video.views,
        },
        "View already recorded for this session."
      )
    );
  }

  await createVideoView({
    video: videoObjectId,
    viewer: viewerId,
    viewerKey,
    sessionId,
  });

  const updatedVideo = await incrementVideoViews(videoObjectId);

  return res.status(200).json(
    new APIResponse(
      200,
      {
        counted: true,
        views: updatedVideo.views,
      },
      "Video view recorded successfully."
    )
  );
});

const seededRandom = (seed) => {
  let value = seed;

  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
};

const shuffleWithSeed = (array, seed) => {
  const random = seededRandom(seed);

  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
};

const getRandomVideoFeed = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit) || 20));

  // Reuse the seed across all pages of the same feed session
  const seed =
    Math.abs(parseInt(req.query.seed)) ||
    Math.floor(Math.random() * 2147483646) + 1;

  const videos = await getRandomVideoFeedRepository();

  // Consistent random order for the same seed
  shuffleWithSeed(videos, seed);

  const total = videos.length;
  const startIndex = (page - 1) * limit;
  const paginatedVideos = videos.slice(startIndex, startIndex + limit);

  return res.status(200).json(
    new APIResponse(
      200,
      {
        videos: paginatedVideos,
        pagination: {
          page,
          limit,
          total,
          hasMore: startIndex + paginatedVideos.length < total,
          seed,
        },
      },
      "Video feed fetched successfully!"
    )
  );
});

export {
  getAllVideos,
  publishAVideo,
  getVideoById,
  getMyVideos,
  recordVideoView,
  updateVideo,
  deleteVideo,
  togglePublishStatus,
  streamVideo,
  streamHLSFile,
  createStreamToken,
  searchVideos,
  getVideosByUsername,
  getRandomVideoFeed,
};
