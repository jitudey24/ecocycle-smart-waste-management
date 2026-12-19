import express from "express";
import cors from "cors";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import { getAuth } from "./lib/auth.js";
import { env } from "./config/env.js";
import health from "./routes/health.routes.js";
import categories from "./routes/category.routes.js";
import requests from "./routes/request.routes.js";
import admin from "./routes/admin.routes.js";
import operator from "./routes/operator.routes.js";
import serviceAreas from "./routes/service-area.routes.js";

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.all("/api/auth/*splat", toNodeHandler(getAuth()));
  app.use(express.json({ limit: "2mb" }));
  app.use("/api/v1/health", health);
  app.use("/health", health);
  app.use("/api/v1/categories", categories);
  app.use("/api/v1/service-areas", serviceAreas);
  app.use("/api/v1/requests", requests);
  app.use("/api/v1/admin", admin);
  app.use("/api/v1/operator", operator);
  app.use((_req, res) => res.status(404).json({ success: false, message: "Route not found" }));
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  });
  return app;
}
