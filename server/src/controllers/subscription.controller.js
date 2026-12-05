import mongoose from "mongoose";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  toggleSubscription as toggleSubscriptionService,
  getChannelSubscribers as getChannelSubscribersService,
  getSubscribedChannels as getSubscribedChannelsService,
  checkSubscriptionStatus as checkSubscriptionStatusService,
} from "../services/subscription.service.js";

const toggleSubscription = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized Request!");
  }

  const { channelId } = req.params;
  // Validate channel ID
  if (!channelId) {
    throw new APIError(400, "Channel ID is required!");
  }

  if (!mongoose.isValidObjectId(channelId)) {
    throw new APIError(400, "Invalid channel ID!");
  }

  const isSubscribed = await toggleSubscriptionService(
    channelId,
    req.user._id,
    req.user.username
  );

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        { isSubscribed },
        isSubscribed
          ? "Channel subscribed successfully"
          : "Channel unsubscribed successfully"
      )
    );
});

const getChannelSubscribers = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { channelId } = req.params;

  if (!mongoose.isValidObjectId(channelId)) {
    throw new APIError(400, "Invalid channel ID");
  }

  const { page = 1, limit = 20, sortType = "desc" } = req.query;

  const subscribers = await getChannelSubscribersService(
    channelId,
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(200, subscribers, "Subscribers fetched successfully")
    );
});

const getSubscribedChannels = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError(401, "Unauthorized request!");
  }

  const { userId } = req.params;

  if (!mongoose.isValidObjectId(userId)) {
    throw new APIError(400, "Invalid user ID");
  }

  const { page = 1, limit = 20, sortType = "desc" } = req.query;

  const subscribedChannels = await getSubscribedChannelsService(
    userId,
    sortType,
    page,
    limit
  );

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        subscribedChannels,
        "Subscribed channels fetched successfully"
      )
    );
});

const checkSubscriptionStatus = asyncHandler(async (req, res) => {
  const { channelId } = req.params;

  if (!channelId) {
    throw new APIError(400, "Channel id is required!");
  }

  if (!mongoose.isValidObjectId(channelId)) {
    throw new APIError(400, "Invalid channel id!");
  }

  const isSubscribed = await checkSubscriptionStatusService(
    channelId,
    req.user?._id
  );

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        { isSubscribed },
        "Subscription status fetched successfully"
      )
    );
});

export {
  toggleSubscription,
  getSubscribedChannels,
  getChannelSubscribers,
  checkSubscriptionStatus,
};
