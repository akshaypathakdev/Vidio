import { Router } from "express";

import {
  addSearchHistory,
  getSearchHistory,
  deleteSearchHistory,
  clearSearchHistory,
} from "../controllers/searchHistory.controller.js";

import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validateSearchQuery } from "../middlewares/validators/searchHistory.validator.js";

const router = Router();

router.use(verifyJWT);

router
  .route("/")
  .post(validateSearchQuery, addSearchHistory)
  .get(getSearchHistory);

router.route("/clear").delete(clearSearchHistory);

router
  .route("/:searchHistoryId")
  .delete(deleteSearchHistory);


export default router;