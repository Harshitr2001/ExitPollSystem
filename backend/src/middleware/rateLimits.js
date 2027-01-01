import { rateLimit } from "express-rate-limit";

const limit = (max, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    // Only failures count, so normal use is never blocked.
    skipSuccessfulRequests: true,
    message: { error: message },
  });

export const loginLimit = () => limit(20, "Too many failed logins. Try again in 15 minutes.");
export const cardCheckLimit = () => limit(20, "Too many failed attempts. Try again in 15 minutes.");
