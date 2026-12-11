import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { rateLimitRedis } from "../config/redis.js";

const redisStore = (prefix) =>
    new RedisStore({
        prefix,
        sendCommand: (command, ...args) =>
            rateLimitRedis.call(command, ...args),
    });

// General API limiter
export const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,

    store: redisStore("rl:api:"),

    message: {
        success: false,
        message: "Too many requests. Please try again later.",
    },

    // Video stream and HLS file requests need separate treatment.
    skip: (req) => {
        const path = req.originalUrl.split("?")[0];

        return (
            /^\/api\/v1\/videos\/[^/]+\/stream$/.test(path) ||
            /^\/api\/v1\/videos\/stream\//.test(path)
        );
    },
});

// Login limiter
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,

    store: redisStore("rl:login:"),

    message: {
        success: false,
        message: "Too many login attempts. Please try again later.",
    },
});

// Registration limiter
export const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,

    store: redisStore("rl:register:"),

    message: {
        success: false,
        message: "Too many registration attempts. Please try again later.",
    },
});

// Forgot password limiter
export const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    standardHeaders: "draft-8",
    legacyHeaders: false,

    store: redisStore("rl:forgot-password:"),

    message: {
        success: false,
        message: "Too many password recovery attempts. Please try again later.",
    },
});

export const publishVideoLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: redisStore("rl:publish-video:"),

    // Limit uploads per authenticated user
    keyGenerator: (req) => req.user._id.toString(),

    message: {
        success: false,
        message: "Upload limit reached. Please try again later.",
    },
});
