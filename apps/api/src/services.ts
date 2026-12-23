import type { Database } from "@hamptermail/db";
import type { Env } from "./config/env.js";
import type { Logger } from "./config/logger.js";
import { createSecretBox } from "./lib/secret-box.js";
import { createAuth, type Auth } from "./modules/auth/auth.js";
import { createDevicesRepository } from "./modules/devices/devices.repository.js";
import { createDomainsRepository } from "./modules/domains/domains.repository.js";
import { createDomainsService, type DomainsService } from "./modules/domains/domains.service.js";
import { createAuthEmails } from "./modules/email/auth-emails.js";
import { createMailer } from "./modules/email/create-mailer.js";
import type { Mailer } from "./modules/email/mailer.js";
import { createSafeMailer } from "./modules/email/safe-mailer.js";
import { createUserEmails } from "./modules/email/user-emails.js";
import { createHealthRepository } from "./modules/health/health.repository.js";
import { createHealthService, type HealthService } from "./modules/health/health.service.js";
import { createImapMailStore, type MailStore } from "./modules/mail/mail-store.js";
import { createMailService, type MailService } from "./modules/mail/mail.service.js";
import { checkMailLogin, type CheckMailLogin } from "./modules/mailboxes/check-mail-login.js";
import { createMailboxesRepository } from "./modules/mailboxes/mailboxes.repository.js";
import {
  createMailboxesService,
  type MailboxesService,
} from "./modules/mailboxes/mailboxes.service.js";
import { generateSetupCode } from "./modules/setup/setup-code.js";
import { createSetupRepository } from "./modules/setup/setup.repository.js";
import { createSetupService, type SetupService } from "./modules/setup/setup.service.js";
import { createInviteLinks } from "./modules/users/invite-link.js";
import { createUsersRepository } from "./modules/users/users.repository.js";
import { createUsersService, type UsersService } from "./modules/users/users.service.js";

export interface Services {
  auth: Auth;
  domains: DomainsService;
  health: HealthService;
  mail: MailService;
  mailboxes: MailboxesService;
  setup: SetupService;
  users: UsersService;
}

// The parts that talk to other servers, so tests can replace them.
export interface Connections {
  mailer: Mailer;
  checkLogin: CheckMailLogin;
  mailStore: MailStore;
}

export function createServices(
  db: Database,
  env: Env,
  logger: Logger,
  connections: Partial<Connections> = {},
): Services {
  const mailer = createSafeMailer(connections.mailer ?? createMailer(env, logger), logger);
  const auth = createAuth(db, env, createAuthEmails(mailer, env), createDevicesRepository(db));
  const domains = createDomainsRepository(db);
  const mailboxes = createMailboxesRepository(db);
  const passwords = createSecretBox(env.AUTH_SECRET, "mailbox-passwords");

  return {
    auth,
    domains: createDomainsService(domains),
    health: createHealthService(createHealthRepository(db)),
    mail: createMailService({
      mailboxes,
      passwords,
      store: connections.mailStore ?? createImapMailStore(),
    }),
    mailboxes: createMailboxesService({
      repository: mailboxes,
      domains,
      passwords,
      checkLogin: connections.checkLogin ?? checkMailLogin,
    }),
    setup: createSetupService(createSetupRepository(db), env.SETUP_TOKEN ?? generateSetupCode()),
    users: createUsersService(
      createUsersRepository(db),
      createInviteLinks(auth, env.APP_URL),
      createUserEmails(mailer, env),
    ),
  };
}
