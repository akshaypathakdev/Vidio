import { Router } from "express";
import {
  createTweet,
  deleteTweet,
  getUserTweets,
  updateTweet,
} from "../controllers/tweet.controller.js";
import {
  verifyJWT,
  optionalVerifyJWT,
} from "../middlewares/auth.middleware.js";
import { isEmailVerified } from "../middlewares/emailVerification.middleware.js";
import {
  validateCreateTweet,
  validateTweetId,
  validateUserId,
} from "../middlewares/validators/tweet.validator.js";

const router = Router();

router
  .route("/")
  .post(verifyJWT, isEmailVerified, validateCreateTweet, createTweet);
router
  .route("/user/:userId")
  .get(optionalVerifyJWT, validateUserId, getUserTweets);
router
  .route("/:tweetId")
  .patch(verifyJWT, isEmailVerified, validateTweetId, updateTweet)
  .delete(verifyJWT, isEmailVerified, validateTweetId, deleteTweet);

export default router;
