import { APIError } from "../utils/APIError.js";
import { getSocketIO } from "../sockets/socket.manager.js";
import {
  createTweet as createTweetRepository,
  getTweetSubscribers,
  createNotifications,
  getUserTweets as getUserTweetsRepository,
  findOwnedTweet,
  saveTweet,
  deleteTweet,
} from "../repositories/tweet.repository.js";

const createTweet = async (content, userId, username) => {
  const tweet = await createTweetRepository(content, userId);

  const subscriptions = await getTweetSubscribers(userId);

  const notifications = subscriptions.map((subscription) => ({
    recipient: subscription.subscriber,
    sender: userId,
    type: "new_tweet",
    message: `${username} posted a new tweet`,
    resource: tweet._id,
  }));

  if (notifications.length > 0) {
    // Bulk insert notifications instead of creating them individually for each subscriber using inserMany()
    await createNotifications(notifications);
  }

  const io = getSocketIO();

  for (const subscription of subscriptions) {
    io.to(`userId:${subscription.subscriber}`).emit("notification", {
      recipient: subscription.subscriber,
      sender: userId,
      type: "new_tweet",
      message: `${username} posted a new tweet`,
      resource: tweet._id,
    });
  }

  return tweet;
};

const getUserTweets = async (userId) => {
  const tweets = await getUserTweetsRepository(userId);

  if (tweets.length === 0) {
    throw new APIError(404, "No tweets found for this user");
  }

  return tweets;
};

const updateTweet = async (tweetId, userId, content) => {
  const tweet = await findOwnedTweet(tweetId, userId);

  if (!tweet) {
    throw new APIError(404, "Tweet not found or access denied!");
  }

  if (!content?.trim()) {
    throw new APIError(400, "Content is required!");
  }

  tweet.content = content;

  await saveTweet(tweet);

  return tweet;
};

const deleteTweetById = async (tweetId, userId) => {
  const tweet = await findOwnedTweet(tweetId, userId);

  if (!tweet) {
    throw new APIError(404, "Tweet not found or access denied!");
  }

  await deleteTweet(tweet);
};

export { createTweet, getUserTweets, updateTweet, deleteTweetById };
