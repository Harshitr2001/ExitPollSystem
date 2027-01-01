import "dotenv/config";
import { z } from "zod";

const HARDHAT_ACCOUNT_1_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const secret = z.string().min(32, "must be at least 32 characters");

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("production"),
    PORT: z.coerce.number().int().positive().default(4191),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, "must be a MongoDB address"),
    CLIENT_ORIGIN: z
      .string()
      .min(1)
      .transform((value) => value.split(",").map((origin) => origin.trim())),
    JWT_SECRET: secret,
    ID_HASH_SECRET: secret,
    RPC_URL: z.url(),
    REGISTRAR_PRIVATE_KEY: z.string().regex(/^0x[0-9a-fA-F]{64}$/, "must be a private key"),
    CLOUDINARY_CLOUD_NAME: z.string().default(""),
    CLOUDINARY_API_KEY: z.string().default(""),
    CLOUDINARY_API_SECRET: z.string().default(""),
  })
  .superRefine((values, context) => {
    const report = (path, message) => context.addIssue({ code: "custom", path: [path], message });
    const cloudinary = [
      values.CLOUDINARY_CLOUD_NAME,
      values.CLOUDINARY_API_KEY,
      values.CLOUDINARY_API_SECRET,
    ].filter(Boolean).length;

    if (values.JWT_SECRET === values.ID_HASH_SECRET) {
      report("ID_HASH_SECRET", "must differ from JWT_SECRET");
    }
    if (cloudinary !== 0 && cloudinary !== 3) {
      report("CLOUDINARY_CLOUD_NAME", "set all three Cloudinary values or none");
    }
    if (values.NODE_ENV === "production") {
      if (values.REGISTRAR_PRIVATE_KEY.toLowerCase() === HARDHAT_ACCOUNT_1_KEY) {
        report("REGISTRAR_PRIVATE_KEY", "is a published test key, use your own in production");
      }
      if (cloudinary === 0) {
        report("CLOUDINARY_CLOUD_NAME", "Cloudinary is required in production");
      }
    }
  });

const result = schema.safeParse(process.env);
if (!result.success) {
  const problems = result.error.issues.map(
    ({ path, message }) => `  ${path.join(".")}: ${message}`,
  );
  console.error(`Check backend/.env (see .env.example):\n${problems.join("\n")}`);
  process.exit(1);
}

export const env = result.data;
export const isProduction = env.NODE_ENV === "production";
export const usesCloudinary = Boolean(env.CLOUDINARY_CLOUD_NAME);
