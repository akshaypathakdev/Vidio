import { APIError } from "../../utils/APIError.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const validateSearchQuery = asyncHandler(async (req, res, next) => {
  const { query } = req.body;

  if (!query?.trim()) {
    throw new APIError(400, "Search query is required!");
  }

  req.searchHistoryQuery = query.trim();

  next();
});

export { validateSearchQuery };
