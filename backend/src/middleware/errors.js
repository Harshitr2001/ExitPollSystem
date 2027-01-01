import multer from "multer";
import { isProduction } from "../config/env.js";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function notFound(req, res, next) {
  next(new HttpError(404, "Not found"));
}

// Express recognises an error handler by its four arguments.
export function errorHandler(error, req, res, _next) {
  let { status = 500, message } = error;

  if (error instanceof multer.MulterError) {
    status = 400;
    message = error.code === "LIMIT_FILE_SIZE" ? "The image must be 2 MB or smaller" : message;
  } else if (error.code === 11000) {
    status = 409;
    message = "That record already exists";
  } else if (error.type?.startsWith("entity.")) {
    message = "The request body could not be read";
  }

  if (status >= 500) {
    console.error(error);
    if (isProduction || !(error instanceof HttpError)) message = "Something went wrong";
  }
  res.status(status).json({ error: message });
}
