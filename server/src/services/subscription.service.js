import { APIError } from "../utils/APIError.js";
import { getSocketIO } from "../sockets/socket.manager.js";
import {
  findUserById,
  findUserIdById,
  findSubscription,
  deleteSubscription,
  createSubscription,
  createNotification,
  getChannelSubscribers as getChannelSubscribersRepository,
  getSubscribedChannels as getSubscribedChannelsRepository,
  subscriptionExists,
} from "../repositories/subscription.repository.js";

const toggleSubscription = async (channelId, subscriberId, username) => {
  // Find channel
  const channel = await findUserById(channelId);

  if (!channel) {
    throw new APIError(404, "Channel not found!");
  }

  // Prevent self-subscription
  if (channel._id.equals(subscriberId)) {
    throw new APIError(400, "You cannot subscribe to yourself!");
  }

  // Check existing subscription
  const existingSubscription = await findSubscription(channelId, subscriberId);

  let isSubscribed;

  if (existingSubscription) {
    // Unsubscribe
    await deleteSubscription(existingSubscription);
    isSubscribed = false;
  } else {
    // Subscribe
    const subscription = await createSubscription(channelId, subscriberId);

    isSubscribed = true;

    // Create notification
    const notification = await createNotification({
      recipient: channelId,
      sender: subscriberId,
      type: "new_subscriber",
      message: `${username} subscribed to your channel`,
      resource: subscription._id,
    });

    // Emit real-time notification
    const io = getSocketIO();

    io.to(`userId:${channelId}`).emit("notification", notification);
  }

  return isSubscribed;
};

const getChannelSubscribers = async (channelId, sortType, page, limit) => {
  const channel = await findUserIdById(channelId);

  if (!channel) {
    throw new APIError(404, "Channel not found");
  }

  return getChannelSubscribersRepository(channelId, sortType, page, limit);
};

const getSubscribedChannels = async (userId, sortType, page, limit) => {
  const channel = await findUserIdById(userId);

  if (!channel) {
    throw new APIError(404, "User not found");
  }

  const subscribedChannels = await getSubscribedChannelsRepository(
    userId,
    sortType,
    page,
    limit
  );

  // if (subscribedChannels.docs.length === 0) {
  //   throw new APIError(404, "No subscribed channel found");
  // }

  return subscribedChannels;
};

const checkSubscriptionStatus = async (channelId, userId) => {
  const channel = await findUserIdById(channelId);

  if (!channel) {
    throw new APIError(404, "Channel not found!");
  }

  let isSubscribed = false;

  if (userId) {
    const subscription = await subscriptionExists(channelId, userId);

    isSubscribed = Boolean(subscription);
  }

  return isSubscribed;
};

export {
  toggleSubscription,
  getChannelSubscribers,
  getSubscribedChannels,
  checkSubscriptionStatus,
};
