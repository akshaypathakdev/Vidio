import { APIError } from "../utils/APIError.js";
import {
  findVideoById,
  findWatchLater,
  createWatchLater,
  deleteWatchLater,
  getWatchLaterVideos as getWatchLaterVideosRepository,
} from "../repositories/watchLater.repository.js";

const addToWatchLater = async (videoId, userId) => {
  const video = await findVideoById(videoId);

  if (!video) {
    throw new APIError(404, "Video not found!");
  }

  const alreadyExists = await findWatchLater(videoId, userId);

  if (alreadyExists) {
    throw new APIError(400, "Video already exists in watch later!");
  }

  const watchLater = await createWatchLater(videoId, userId);

  if (!watchLater) {
    throw new APIError(500, "Video could not be added to watch later!");
  }

  return watchLater;
};

const removeFromWatchLater = async (videoId, userId) => {
  const doesExist = await findWatchLater(videoId, userId);

  if (!doesExist) {
    throw new APIError(400, "Video does not exist in watch later!");
  }

  await deleteWatchLater(doesExist);
};

const getWatchLaterVideos = (userId, sortType, page, limit) =>
  getWatchLaterVideosRepository(userId, sortType, page, limit);

export { addToWatchLater, removeFromWatchLater, getWatchLaterVideos };
