import { Router } from "express";
import {
  deleteVideo,
  getAllVideos,
  getVideoById,
  recordVideoView,
  publishAVideo,
  togglePublishStatus,
  updateVideo,
  streamVideo,
  streamHLSFile,
  createStreamToken,
  getVideosByUsername,
  searchVideos,
  getMyVideos,
  getRandomVideoFeed,
} from "../controllers/video.controller.js";
import {
  verifyJWT,
  verifyStreamToken,
  optionalVerifyJWT,
} from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import { isEmailVerified } from "../middlewares/emailVerification.middleware.js";
import {
  validateHlsPath,
  validateOptionalUserId,
  validatePublishVideo,
  validateRecordVideoView,
  validateRandomVideoFeed,
  validateStreamVideoId,
  validateStreamTokenVideoId,
  validateUsername,
  validateVideoId,
  validateVideoSearch,
  validateVideoUpdate,
} from "../middlewares/validators/video.validator.js";
import { publishVideoLimiter } from "../middlewares/rateLimit.middleware.js";

const router = Router();
// router.use(verifyJWT); // Apply verifyJWT middleware to all routes in this file

router
  .route("/")
  .get(optionalVerifyJWT, validateOptionalUserId, getAllVideos)
  .post(
    verifyJWT,
    publishVideoLimiter,
    isEmailVerified,
    upload.fields([
      {
        name: "videoFile",
        maxCount: 1,
      },
      {
        name: "thumbnail",
        maxCount: 1,
      },
    ]),
    validatePublishVideo,
    publishAVideo
  );

router
  .route("/search")
  .get(optionalVerifyJWT, validateVideoSearch, searchVideos);
router.route("/me").get(verifyJWT, getMyVideos);

router
  .route("/feed")
  .get(optionalVerifyJWT, validateRandomVideoFeed, getRandomVideoFeed);

router
  .route("/:videoId")
  .get(optionalVerifyJWT, validateVideoId, getVideoById)
  .delete(verifyJWT, isEmailVerified, validateVideoId, deleteVideo)
  .patch(
    verifyJWT,
    isEmailVerified,
    upload.single("thumbnail"),
    validateVideoId,
    validateVideoUpdate,
    updateVideo
  );

router.post(
  "/:videoId/view",
  optionalVerifyJWT,
  validateRecordVideoView,
  recordVideoView
);

router
  .route("/c/:username/videos")
  .get(optionalVerifyJWT, validateUsername, getVideosByUsername);

router
  .route("/toggle/publish/:videoId")
  .patch(verifyJWT, isEmailVerified, validateVideoId, togglePublishStatus);

router
  .route("/:videoId/stream-token")
  .post(optionalVerifyJWT, validateStreamTokenVideoId, createStreamToken);

router
  .route("/:videoId/stream")
  .get(verifyStreamToken, validateStreamVideoId, streamVideo);
router
  .route("/stream/{*hlsPath}")
  .get(verifyStreamToken, validateHlsPath, streamHLSFile);

export default router;
