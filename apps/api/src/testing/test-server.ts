import { createTestDatabase } from "@hamptermail/db/testing";
import { parseEnv } from "../config/env.js";
import { createLogger } from "../config/logger.js";
import { buildServer } from "../server.js";
import { createServices, type Connections, type Services } from "../services.js";
import { createTestMailer } from "./test-mailer.js";

export const testEnv = parseEnv({
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  DATABASE_URL: "postgres://localhost:5432/hamptermail",
  AUTH_SECRET: "test-secret-that-is-at-least-32-characters-long",
});

export async function createTestServer(
  overrides: Partial<Services> = {},
  env = testEnv,
  connections: Partial<Connections> = {},
) {
  const database = await createTestDatabase();
  const logger = createLogger(env);
  const { mailer: testMailer, sent: emails } = createTestMailer();
  const services = {
    ...createServices(database.db, env, logger, { mailer: testMailer, ...connections }),
    ...overrides,
  };
  const app = await buildServer(env, services, logger);

  app.addHook("onClose", async () => {
    await database.close();
  });

  return { app, services, db: database.db, emails };
}
