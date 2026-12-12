import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  publishAVideo as publishAVideoService,
  getAllVideos as getAllVideosService,
  getMyVideos as getMyVideosService,
  getVideosByUsername as getVideosByUsernameService,
  getVideoById as getVideoByIdService,
  updateVideo as updateVideoService,
  deleteVideo as deleteVideoService,
  togglePublishStatus as togglePublishStatusService,
  streamVideo as streamVideoService,
  streamHLSFile as streamHLSFileService,
  createStreamToken as createStreamTokenService,
  searchVideos as searchVideosService,
  recordVideoView as recordVideoViewService,
  getRandomVideoFeedService,
} from "../services/video.service.js";

const publishAVideo = asyncHandler(async (req, res) => {
  const { title, description = "", tags = [] } = req.body;

  const videoFile = req.files?.videoFile?.[0];
  const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;
  const userId = req.user?._id;

  const video = await publishAVideoService(
    title,
    description,
    tags,
    videoFile,
    thumbnailLocalPath,
    userId,
    req.user?.username,
    req.videoMetadata
  );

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

  const result = await getAllVideosService(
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

  const result = await getMyVideosService(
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
  let {
    page = 1,
    limit = 10,
    query,
    sortBy = "createdAt",
    sortType = "desc",
  } = req.query;
  const result = await getVideosByUsernameService(
    username,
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

  const video = await getVideoByIdService(videoId, req.user?._id);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        video,
        "Video Received Successfully!"
      )
    );
});

const updateVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  const { title, description, tags, isPublished } = req.body;
  const newThumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

  const video = await updateVideoService(
    videoId,
    req.user._id,
    title,
    description,
    tags,
    isPublished,
    newThumbnailLocalPath
  );

  return res
    .status(200)
    .json(new APIResponse(200, video, "Video updated successfully!"));
});

const deleteVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  await deleteVideoService(videoId, req.user._id);

  return res
    .status(200)
    .json(new APIResponse(200, null, "Video deleted successfully!"));
});

const togglePublishStatus = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  const video = await togglePublishStatusService(videoId, req.user._id);

  return res
    .status(200)
    .json(new APIResponse(200, video, "Publish status updated successfully!"));
});

const streamVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  const response = await streamVideoService(videoId);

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
});

const streamHLSFile = asyncHandler(async (req, res) => {
  const { hlsPath } = req.params;
  //hlsPath: [ '37285b97-6bd8-4b55-9b8e-9dd786371785', '144p', 'playlist.m3u8' ]
  // console.log("HLS params:", req.params);
  // console.log("Stream token:", req.stream);
  // console.log("B2 key:", `videos/${hlsPath.join("/")}`);

  const { response, fileName } = await streamHLSFileService(
    hlsPath,
    req.stream.processingId
  );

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

  const token = await createStreamTokenService(videoId, req.user?._id);

  return res
    .status(200)
    .json(
      new APIResponse(200, { token }, "Stream token generated successfully")
    );
});

const searchVideos = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const { q } = req.videoSearch;

  const result = await searchVideosService(q, page, limit, req.user?._id);

  return res
    .status(200)
    .json(new APIResponse(200, result, "Search results fetched successfully!"));
});

const recordVideoView = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  const { sessionId } = req.body;

  const viewerId = req.user?._id || null;

  const result = await recordVideoViewService(videoId, sessionId, viewerId);

  if (!result.counted) {
    return res.status(200).json(
      new APIResponse(
        200,
        {
          counted: false,
          views: result.views,
        },
        "View already recorded for this session."
      )
    );
  }

  return res.status(200).json(
    new APIResponse(
      200,
      {
        counted: true,
        views: result.views,
      },
      "Video view recorded successfully."
    )
  );
});

const getRandomVideoFeed = asyncHandler(async (req, res) => {
  const { limit } = req.videoFeedPagination;

  let cursor = null;

  if (req.query.cursor) {
    try {
      cursor = JSON.parse(
        Buffer.from(
          req.query.cursor,
          "base64url"
        ).toString("utf8")
      );
    } catch {
      throw new APIError(400, "Invalid feed cursor");
    }
  }

  const feed = await getRandomVideoFeedService(
    limit,
    req.query.seed,
    cursor
  );

  return res.status(200).json(
    new APIResponse(
      200,
      feed,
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
