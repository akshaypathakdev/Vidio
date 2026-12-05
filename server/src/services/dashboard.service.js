import {
  calculateChannelStats as calculateChannelStatsRepository,
  getChannelVideos as getChannelVideosRepository,
} from "../repositories/dashboard.repository.js";

const calculateChannelStats = (userId) =>
  calculateChannelStatsRepository(userId);

const getChannelVideos = (userId, sortType, page, limit) =>
  getChannelVideosRepository(userId, sortType, page, limit);

export { calculateChannelStats, getChannelVideos };
