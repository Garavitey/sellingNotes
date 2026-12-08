import type { ApiError } from "@sellingnotes/shared";
import cors from "cors";
import express from "express";
import { config } from "./config";
import { healthRouter } from "./routes/health";

/** Builds the Express app without starting a server, so tests can use it directly. */
export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors({ origin: config.webOrigin, credentials: true }));
  app.use(express.json());

  app.use("/api", healthRouter);

  // Unknown routes. Step 2 replaces this with the shared error handling in src/lib/errors.ts.
  app.use((_req, res) => {
    const body: ApiError = { error: { code: "NOT_FOUND", message: "Route not found" } };
    res.status(404).json(body);
  });

  return app;
}
