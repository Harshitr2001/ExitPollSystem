import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env, isProduction } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { accountRoutes } from "./routes/accounts.js";
import { adminRoutes } from "./routes/admin.js";
import { registrationRoutes } from "./routes/registration.js";
import { UPLOADS_DIR } from "./services/logoStorage.js";

export function createApp({ election }) {
  const app = express();
  // Hosts such as Render put one proxy in front, which carries the visitor's address.
  if (isProduction) app.set("trust proxy", 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: env.CLIENT_ORIGIN }));
  app.use(express.json({ limit: "20kb" }));
  app.use("/uploads", express.static(UPLOADS_DIR, { index: false }));

  app.get("/api/contract", async (req, res) => res.json(await election.getDeployment()));
  app.use("/api", accountRoutes());
  app.use("/api", registrationRoutes({ election }));
  app.use("/api/admin", adminRoutes({ election }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
