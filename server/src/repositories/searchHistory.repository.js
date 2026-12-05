import { SearchHistory } from "../models/searchHistory.model.js";

const saveSearchHistory = (userId, query) =>
  SearchHistory.findOneAndUpdate(
    {
      user: userId,
      query: query.toLowerCase(),
    },
    {
      $set: {
        searchedAt: new Date(),
      },
      $setOnInsert: {
        user: userId,
        query: query.toLowerCase(),
      },
    },
    {
      new: true,
      upsert: true,
    }
  );

const getSearchHistory = (userId, page, limit) =>
  SearchHistory.aggregatePaginate(
    SearchHistory.aggregate([
      {
        $match: {
          user: userId,
        },
      },
      {
        $sort: {
          searchedAt: -1,
        },
      },
      {
        $project: {
          query: 1,
          searchedAt: 1,
        },
      },
    ]),
    {
      page: Number(page),
      limit: Number(limit),
    }
  );

const deleteSearchHistory = (searchHistoryId, userId) =>
  SearchHistory.findOneAndDelete({
    _id: searchHistoryId,
    user: userId,
  });

const clearSearchHistory = (userId) =>
  SearchHistory.deleteMany({
    user: userId,
  });

export {
  saveSearchHistory,
  getSearchHistory,
  deleteSearchHistory,
  clearSearchHistory,
};
