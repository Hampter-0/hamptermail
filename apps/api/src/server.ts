import { fastify } from "fastify";
import type { Env } from "./config/env.js";
import { createLogger, type Logger } from "./config/logger.js";
import { registerAccountRoutes } from "./modules/account/account.routes.js";
import { registerAuthRoutes } from "./modules/auth/auth.routes.js";
import { registerDomainsRoutes } from "./modules/domains/domains.routes.js";
import { registerEventsRoutes } from "./modules/events/events.routes.js";
import { registerHealthRoutes } from "./modules/health/health.routes.js";
import { registerInboxRoutes } from "./modules/inbox/inbox.routes.js";
import { registerMailRoutes } from "./modules/mail/mail.routes.js";
import { registerMailboxesRoutes } from "./modules/mailboxes/mailboxes.routes.js";
import { registerServerAccountsRoutes } from "./modules/server-accounts/server-accounts.routes.js";
import { registerSetupRoutes } from "./modules/setup/setup.routes.js";
import { registerContactsRoutes } from "./modules/contacts/contacts.routes.js";
import { registerPreferencesRoutes } from "./modules/preferences/preferences.routes.js";
import { registerPushRoutes } from "./modules/push/push.routes.js";
import { registerTemplatesRoutes } from "./modules/templates/templates.routes.js";
import { registerUpdatesRoutes } from "./modules/updates/updates.routes.js";
import { registerUsersRoutes } from "./modules/users/users.routes.js";
import { registerWebApp } from "./plugins/web-app.js";
import type { Services } from "./services.js";

export async function buildServer(
  env: Env,
  services: Services,
  logger: Logger = createLogger(env),
) {
  const app = fastify({ loggerInstance: logger, trustProxy: env.TRUST_PROXY });

  registerHealthRoutes(app, services.health);
  registerAuthRoutes(app, services.auth);
  registerAccountRoutes(app, services.account, services.auth);
  registerSetupRoutes(app, services.setup);
  registerDomainsRoutes(app, services.domains, services.auth);
  registerMailRoutes(app, services, services.auth);
  registerMailboxesRoutes(app, services.mailboxes, services.auth);
  registerServerAccountsRoutes(app, services.serverAccounts, services.auth);
  registerContactsRoutes(app, services.contacts, services.auth);
  registerInboxRoutes(app, services.inbox, services.auth);
  registerEventsRoutes(app, services.events, services.auth);
  registerPreferencesRoutes(app, services.preferences, services.auth);
  registerPushRoutes(app, services.push, services.auth);
  registerTemplatesRoutes(app, services.templates, services.auth);
  registerUpdatesRoutes(app, services.updates, services.auth);
  registerUsersRoutes(app, services.users, services.auth);

  if (env.WEB_DIST_DIR) {
    await registerWebApp(app, env.WEB_DIST_DIR);
  }

  return app;
}
