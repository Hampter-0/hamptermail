import { createTestDatabase } from "@hamptermail/db/testing";
import { parseEnv } from "../config/env.js";
import { buildServer } from "../server.js";
import { createServices, type Services } from "../services.js";

export const testEnv = parseEnv({
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  DATABASE_URL: "postgres://localhost:5432/hamptermail",
});

export async function createTestServer(overrides: Partial<Services> = {}, env = testEnv) {
  const database = await createTestDatabase();
  const services = { ...createServices(database.db), ...overrides };
  const app = await buildServer(env, services);

  app.addHook("onClose", async () => {
    await database.close();
  });

  return { app, services, db: database.db };
}
