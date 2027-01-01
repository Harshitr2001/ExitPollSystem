// Import this before anything else: it fixes the settings so the tests never read backend/.env.
import { randomBytes } from "node:crypto";

Object.assign(process.env, {
  NODE_ENV: "test",
  MONGODB_URI: "mongodb://127.0.0.1:27017/exitpoll_test",
  CLIENT_ORIGIN: "http://localhost:4192",
  JWT_SECRET: randomBytes(32).toString("hex"),
  ID_HASH_SECRET: randomBytes(32).toString("hex"),
  REGISTRAR_PRIVATE_KEY: `0x${randomBytes(32).toString("hex")}`,
  RPC_URL: "http://127.0.0.1:1",
  CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_API_KEY: "",
  CLOUDINARY_API_SECRET: "",
});
