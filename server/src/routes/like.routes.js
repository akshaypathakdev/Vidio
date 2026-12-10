import { Router } from "express";
import {
  getLikedVideos,
  getLikedTweets,
  toggleCommentLike,
  toggleVideoLike,
  toggleTweetLike,
} from "../controllers/like.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { isEmailVerified } from "../middlewares/emailVerification.middleware.js";
import {
  validateCommentId,
  validateTweetId,
  validateVideoId,
} from "../middlewares/validators/like.validator.js";

const router = Router();
router.use(verifyJWT); // Apply verifyJWT middleware to all routes in this file

router
  .route("/toggle/v/:videoId")
  .post(isEmailVerified, validateVideoId, toggleVideoLike);
router
  .route("/toggle/c/:commentId")
  .post(isEmailVerified, validateCommentId, toggleCommentLike);
router
  .route("/toggle/t/:tweetId")
  .post(isEmailVerified, validateTweetId, toggleTweetLike);
router.route("/videos").get(getLikedVideos);
router.route("/tweets").get(getLikedTweets);

export default router;
