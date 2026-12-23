import type { Database } from "@hamptermail/db";
import type { Env } from "./config/env.js";
import type { Logger } from "./config/logger.js";
import { createAuth, type Auth } from "./modules/auth/auth.js";
import { createDevicesRepository } from "./modules/devices/devices.repository.js";
import { createAuthEmails } from "./modules/email/auth-emails.js";
import { createSafeMailer } from "./modules/email/safe-mailer.js";
import { createMailer } from "./modules/email/create-mailer.js";
import type { Mailer } from "./modules/email/mailer.js";
import { createHealthRepository } from "./modules/health/health.repository.js";
import { createHealthService, type HealthService } from "./modules/health/health.service.js";
import { generateSetupCode } from "./modules/setup/setup-code.js";
import { createSetupRepository } from "./modules/setup/setup.repository.js";
import { createSetupService, type SetupService } from "./modules/setup/setup.service.js";

export interface Services {
  auth: Auth;
  health: HealthService;
  setup: SetupService;
}

export function createServices(
  db: Database,
  env: Env,
  logger: Logger,
  mailer: Mailer = createMailer(env, logger),
): Services {
  return {
    auth: createAuth(
      db,
      env,
      createAuthEmails(createSafeMailer(mailer, logger), env),
      createDevicesRepository(db),
    ),
    health: createHealthService(createHealthRepository(db)),
    setup: createSetupService(createSetupRepository(db), env.SETUP_TOKEN ?? generateSetupCode()),
  };
}
