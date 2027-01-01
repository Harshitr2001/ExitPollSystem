import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { env, usesCloudinary } from "../config/env.js";

export const UPLOADS_DIR = path.join(import.meta.dirname, "../../uploads");

if (usesCloudinary) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

async function saveToCloudinary({ buffer, mimetype }) {
  const { secure_url } = await cloudinary.uploader.upload(
    `data:${mimetype};base64,${buffer.toString("base64")}`,
    { folder: "exit-poll/parties", transformation: { width: 600, height: 600, crop: "limit" } },
  );
  return secure_url;
}

async function saveToDisk({ buffer, extension }) {
  const fileName = `${randomUUID()}.${extension}`;
  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(path.join(UPLOADS_DIR, fileName), buffer);
  return `/uploads/${fileName}`;
}

/** Stores a checked image and returns the address to save on the blockchain. */
export const saveLogo = (file) => (usesCloudinary ? saveToCloudinary(file) : saveToDisk(file));
