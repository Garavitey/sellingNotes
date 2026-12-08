import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { authRouter } from "./auth/routes";
import { config } from "./config";
import { errorHandler, notFoundHandler } from "./lib/errors";
import { healthRouter } from "./routes/health";

/** Builds the Express app without starting a server, so tests can use it directly. */
export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors({ origin: config.webOrigin, credentials: true }));
  app.use(express.json());
  app.use(cookieParser());

  app.use("/api", healthRouter);
  app.use("/api/auth", authRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
