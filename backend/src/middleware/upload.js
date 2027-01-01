import multer from "multer";
import { HttpError } from "./errors.js";

const SIGNATURES = [
  {
    extension: "png",
    matches: (data) => data.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
  },
  { extension: "jpg", matches: (data) => data.subarray(0, 3).toString("hex") === "ffd8ff" },
  {
    extension: "webp",
    matches: (data) =>
      data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP",
  },
];

const readSingleFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

/** Accepts one image. The type comes from the content, not from the name the browser sent. */
export const imageUpload = (field) => [
  readSingleFile.single(field),
  (req, res, next) => {
    const type = req.file && SIGNATURES.find(({ matches }) => matches(req.file.buffer));
    if (!type) throw new HttpError(400, "Choose a PNG, JPEG or WebP image");
    req.file.extension = type.extension;
    next();
  },
];
