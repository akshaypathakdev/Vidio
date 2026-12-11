import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middlewares/error.middleware.js";
import { apiLimiter } from "./middlewares/rateLimit.middleware.js";

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
    maxAge: 600,
  })
);
app.get("/api/v1/debug/ip", (req, res) => {
  res.json({
    ip: req.ip,
    remoteAddress: req.socket.remoteAddress,

    forwardedFor: req.headers["x-forwarded-for"],
    realIp: req.headers["x-real-ip"],
    vercelForwardedFor: req.headers["x-vercel-forwarded-for"],
    cfConnectingIp: req.headers["cf-connecting-ip"],
    trueClientIp: req.headers["true-client-ip"],
  });
});
// General API rate limiter
app.use("/api/v1", apiLimiter);

app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: true, limit: "32kb" }));
app.use(express.static("public"));
app.use(cookieParser());

app.get("/health", (req, res) => {
  //console.log("Health check is called!")
  res.status(200).json({
    status: "OK",
    service: "Vidio API",
    timestamp: new Date().toISOString(),
  });
});

app.get("/health/cron", (req, res) => {
  console.log("/health/cron is called!")
  res.status(200).json({
    status: "OK",
    service: "Vidio API",
    timestamp: new Date().toISOString(),
  });
});

//importing router
import userRouter from "./routes/user.routes.js";
import tweetRouter from "./routes/tweet.routes.js";
import subscriptionRouter from "./routes/subscription.routes.js";
import videoRouter from "./routes/video.routes.js";
import commentRouter from "./routes/comment.routes.js";
import likeRouter from "./routes/like.routes.js";
import playlistRouter from "./routes/playlist.routes.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import watchLater from "./routes/watchLater.routes.js";
import playlistCollaboratorRouter from "./routes/playlistCollaborator.routes.js";
import notificationRouter from "./routes/notification.routes.js";
import searchHistoryRouter from "./routes/searchHistory.routes.js";

//routes declaration
app.use("/api/v1/users", userRouter);
app.use("/api/v1/tweets", tweetRouter);
app.use("/api/v1/subscriptions", subscriptionRouter);
app.use("/api/v1/videos", videoRouter);
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/likes", likeRouter);
app.use("/api/v1/playlist", playlistRouter);
app.use("/api/v1/dashboard", dashboardRouter);
app.use("/api/v1/watch-later", watchLater);
app.use("/api/v1/playlist-collab", playlistCollaboratorRouter);
app.use("/api/v1/notifications", notificationRouter);
app.use("/api/v1/search-history", searchHistoryRouter);

app.use(errorHandler);

export { app };

// https://localhost:15000/api/v1/users/register
// https://localhost:15000/api/v1/users/login
