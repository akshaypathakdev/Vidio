import { asyncHandler } from "../utils/asyncHandler.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import {
  saveSearchHistory as saveSearchHistoryRepository,
  getSearchHistory as getSearchHistoryRepository,
  deleteSearchHistory as deleteSearchHistoryRepository,
  clearSearchHistory as clearSearchHistoryRepository,
} from "../repositories/searchHistory.repository.js";

const addSearchHistory = asyncHandler(async (req, res) => {
  let { query } = req.body;

  if (!query?.trim()) {
    throw new APIError(400, "Search query is required!");
  }

  query = query.trim();

  const searchHistory = await saveSearchHistoryRepository(req.user._id, query);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        searchHistory,
        "Search history saved successfully!"
      )
    );
});

const getSearchHistory = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;

  const result = await getSearchHistoryRepository(req.user._id, page, limit);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        result,
        "Search history fetched successfully!"
      )
    );
});

const deleteSearchHistory = asyncHandler(async (req, res) => {
  const { searchHistoryId } = req.params;

  const deletedSearch = await deleteSearchHistoryRepository(
    searchHistoryId,
    req.user._id
  );

  if (!deletedSearch) {
    throw new APIError(404, "Search history not found!");
  }

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        deletedSearch,
        "Search history deleted successfully!"
      )
    );
});

const clearSearchHistory = asyncHandler(async (req, res) => {
  await clearSearchHistoryRepository(req.user._id);

  return res
    .status(200)
    .json(
      new APIResponse(
        200,
        {},
        "Search history cleared successfully!"
      )
    );
});

export {
  addSearchHistory,
  getSearchHistory,
  deleteSearchHistory,
  clearSearchHistory,
};