import { Router } from "express";
import {
  getSubscribedChannels,
  getChannelSubscribers,
  toggleSubscription,
  checkSubscriptionStatus,
} from "../controllers/subscription.controller.js";
import { verifyJWT, optionalVerifyJWT } from "../middlewares/auth.middleware.js";
import { isEmailVerified } from "../middlewares/emailVerification.middleware.js";
import {
  validateChannelId,
  validateChannelQueryId,
  validateChannelStatusId,
  validateUserId,
} from "../middlewares/validators/subscription.validator.js";

const router = Router();
router.get(
  "/status/:channelId",
  optionalVerifyJWT,
  validateChannelStatusId,
  checkSubscriptionStatus
);
router.use(verifyJWT); // Apply verifyJWT middleware to all routes in this file

router
  .route("/c/:channelId")
  .post(isEmailVerified, validateChannelId, toggleSubscription);
router
  .route("/s/:channelId")
  .get(validateChannelQueryId, getChannelSubscribers);
router.route("/u/:userId").get(validateUserId, getSubscribedChannels);

export default router;
