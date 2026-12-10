import { APIError } from "../utils/APIError.js";
import {
  saveSearchHistory as saveSearchHistoryRepository,
  getSearchHistory as getSearchHistoryRepository,
  deleteSearchHistory as deleteSearchHistoryRepository,
  clearSearchHistory as clearSearchHistoryRepository,
} from "../repositories/searchHistory.repository.js";

const saveSearchHistory = (userId, query) =>
  saveSearchHistoryRepository(userId, query);

const getSearchHistory = (userId, page, limit) =>
  getSearchHistoryRepository(userId, page, limit);

const deleteSearchHistory = async (searchHistoryId, userId) => {
  const deletedSearch = await deleteSearchHistoryRepository(
    searchHistoryId,
    userId
  );

  if (!deletedSearch) {
    throw new APIError(404, "Search history not found!");
  }

  return deletedSearch;
};

const clearSearchHistory = (userId) =>
  clearSearchHistoryRepository(userId);

export {
  saveSearchHistory,
  getSearchHistory,
  deleteSearchHistory,
  clearSearchHistory,
};
