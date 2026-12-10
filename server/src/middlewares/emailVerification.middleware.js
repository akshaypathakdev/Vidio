import { APIError } from "../utils/APIError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const isEmailVerified = asyncHandler((req, res, next) => {
  if (!req.user) {
    throw new APIError(401, "User is not authenticated");
  }

  if (!req.user.isEmailVerified) {
    throw new APIError(
      403,
      "Please verify your email before accessing this resource"
    );
  }

  next();
});

export { isEmailVerified };
