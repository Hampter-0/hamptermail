import { fastify } from "fastify";
import type { Env } from "./config/env.js";
import { createLogger, type Logger } from "./config/logger.js";
import { registerHealthRoutes } from "./modules/health/health.routes.js";
import { registerWebApp } from "./plugins/web-app.js";
import type { Services } from "./services.js";

export async function buildServer(
  env: Env,
  services: Services,
  logger: Logger = createLogger(env),
) {
  const app = fastify({ loggerInstance: logger });

  registerHealthRoutes(app, services.health);

  if (env.WEB_DIST_DIR) {
    await registerWebApp(app, env.WEB_DIST_DIR);
  }

  return app;
}
