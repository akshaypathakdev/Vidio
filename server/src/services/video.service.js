import path from "path";
import crypto from "crypto";
import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { videoProcessingQueue } from "../queues/video.queue.js";
import {
  uploadOnCloudinary,
  deleteFromCloudinary,
} from "./cloudinary.service.js";
import {
  uploadFileToB2,
  deleteOriginalVideoFromB2,
  deleteVideoDirectoryFromB2,
  getFileFromB2,
} from "./b2.service.js";
import { runFFprobe } from "../utils/video-processing/processing-utils/ffprobe.js";
import { getSupportedQualities } from "../utils/video-processing/processing-utils/qualityConfig.js";
import { generateStreamToken } from "../utils/streamToken.js";
import { MAX_VIDEO_DURATION_SECONDS } from "../utils/video-processing/processing-utils/config.js";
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

const publishAVideo = async (
  title,
  description,
  tags,
  videoFile,
  thumbnailLocalPath,
  userId,
  username
) => {
  const videoFileLocalPath = videoFile?.path;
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
        username,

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

  return video;
};

const getAllVideos = (query, sortBy, sortType, userId, page, limit) =>
  getAllVideosRepository(query, sortBy, sortType, userId, page, limit);

const getMyVideos = (userId, query, sortBy, sortType, page, limit) =>
  getMyVideosRepository(userId, query, sortBy, sortType, page, limit);

const getVideosByUsername = async (
  username,
  query,
  sortBy,
  sortType,
  page,
  limit
) => {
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

  return result;
};

const getVideoById = async (videoId, userId) => {
  const currentUserId = userId
    ? new mongoose.Types.ObjectId(userId)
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
  if (userId) {
    await addVideoToWatchHistory(userId, videoObjectId);

    await moveVideoToWatchHistoryEnd(userId, videoObjectId);
  }

  const aggregatedArrayOfVideo = await getVideoByIdRepository(
    videoObjectId,
    currentUserId
  );

  if (!aggregatedArrayOfVideo?.length) {
    throw new APIError(404, "Video dataset error");
  }

  return aggregatedArrayOfVideo[0];
};

const updateVideo = async (
  videoId,
  userId,
  title,
  description,
  tags,
  isPublished,
  newThumbnailLocalPath
) => {
  const video = await findOwnedVideo(videoId, userId);

  if (!video) {
    throw new APIError(404, "Video not found or access denied!");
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

  return video;
};

const deleteVideo = async (videoId, userId) => {
  const video = await findOwnedVideo(videoId, userId);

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
};

const togglePublishStatus = async (videoId, userId) => {
  const video = await findOwnedVideo(videoId, userId);

  if (!video) {
    throw new APIError(404, "Video not found or access denied!");
  }

  video.isPublished = !video.isPublished;
  await saveVideo(video);

  return video;
};

const streamVideo = async (videoId) => {
  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found");
  }

  const key = video.videoFile;
  const response = await getFileFromB2(key);

  if (!response?.Body) {
    throw new Error("B2 returned no response body");
  }

  return response;
};

const streamHLSFile = async (hlsPath, processingId) => {
  //hlsPath: [ '37285b97-6bd8-4b55-9b8e-9dd786371785', '144p', 'playlist.m3u8' ]
  // console.log("B2 key:", `videos/${hlsPath.join("/")}`);

  if (processingId !== hlsPath[0]) {
    throw new APIError(403, "You are not allowed to access this video");
  }

  const key = `videos/${hlsPath.join("/")}`; //join the hlsPath array element

  // console.log("hlsPath:", hlsPath);
  // console.log("B2 key:", key);
  const response = await getFileFromB2(key);

  const fileName = hlsPath[hlsPath.length - 1];

  return { response, fileName };
};

const createStreamToken = async (videoId, userId) => {
  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found");
  }

  // Public videos can be watched anonymously.
  // Unpublished videos are accessible only to their owners.
  if (!video.isPublished) {
    if (!userId || !video.owner.equals(userId)) {
      throw new APIError(403, "You are not allowed to watch this video");
    }
  }

  const processingId = video.videoFile.split("/")[1];

  const token = generateStreamToken({
    userId: userId?.toString() || null,
    videoId,
    processingId,
  });

  return token;
};

const searchVideos = async (query, page, limit, userId) => {
  const result = await searchVideosRepository(query, page, limit);

  // Record search history only for authenticated users
  if (userId) {
    await saveSearchHistory(userId, query);
  }

  return result;
};

const recordVideoView = async (videoId, sessionId, viewerId) => {
  const videoObjectId = new mongoose.Types.ObjectId(videoId);

  const viewerKey = viewerId ? viewerId.toString() : `anonymous:${sessionId}`;

  const video = await findVideoById(videoObjectId);

  if (!video) {
    throw new APIError(404, "Video not found!");
  }

  const existingView = await findVideoView(videoObjectId, viewerKey, sessionId);

  if (existingView) {
    return {
      counted: false,
      views: video.views,
    };
  }

  await createVideoView({
    video: videoObjectId,
    viewer: viewerId,
    viewerKey,
    sessionId,
  });

  const updatedVideo = await incrementVideoViews(videoObjectId);

  return {
    counted: true,
    views: updatedVideo.views,
  };
};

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

const getRandomVideoFeed = async (page, limit, feedSeed) => {
  // Reuse the seed across all pages of the same feed session
  const seed =
    Math.abs(parseInt(feedSeed)) ||
    Math.floor(Math.random() * 2147483646) + 1;

  const videos = await getRandomVideoFeedRepository();

  // Consistent random order for the same seed
  shuffleWithSeed(videos, seed);

  const total = videos.length;
  const startIndex = (page - 1) * limit;
  const paginatedVideos = videos.slice(startIndex, startIndex + limit);

  return {
    videos: paginatedVideos,
    pagination: {
      page,
      limit,
      total,
      hasMore: startIndex + paginatedVideos.length < total,
      seed,
    },
  };
};

export {
  publishAVideo,
  getAllVideos,
  getMyVideos,
  getVideosByUsername,
  getVideoById,
  updateVideo,
  deleteVideo,
  togglePublishStatus,
  streamVideo,
  streamHLSFile,
  createStreamToken,
  searchVideos,
  recordVideoView,
  getRandomVideoFeed,
};
