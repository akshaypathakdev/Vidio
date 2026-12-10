import { Router } from "express";

import {
  addComment,
  addReply,
  deleteComment,
  getCommentById,
  getReplies,
  getRepliesCount,
  getVideoComments,
  updateComment,
} from "../controllers/comment.controller.js";

import {
  verifyJWT,
  optionalVerifyJWT,
} from "../middlewares/auth.middleware.js";
import { isEmailVerified } from "../middlewares/emailVerification.middleware.js";
import {
  validateCommentId,
  validateCommentOrReplyId,
  validateContent,
  validateVideoId,
} from "../middlewares/validators/comment.validator.js";

const router = Router();

// Video comments
router
  .route("/:videoId")
  .get(optionalVerifyJWT, validateVideoId, getVideoComments)
  .post(
    verifyJWT,
    isEmailVerified,
    validateContent,
    validateVideoId,
    addComment
  );

// Individual comment
router
  .route("/c/:commentId")
  .get(optionalVerifyJWT, validateCommentId, getCommentById)
  .patch(
    verifyJWT,
    isEmailVerified,
    validateCommentOrReplyId,
    validateContent,
    updateComment
  )
  .delete(verifyJWT, isEmailVerified, validateCommentId, deleteComment);

// Replies
router
  .route("/c/:commentId/replies")
  .get(optionalVerifyJWT, validateCommentId, getReplies)
  .post(
    verifyJWT,
    isEmailVerified,
    validateContent,
    validateCommentId,
    addReply
  );

// Reply count
router
  .route("/c/:commentId/replies/count")
  .get(optionalVerifyJWT, validateCommentId, getRepliesCount);

export default router;
