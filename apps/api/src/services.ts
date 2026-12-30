import type { Database } from "@hamptermail/db";
import type { Connections } from "./connections.js";
import type { Env } from "./config/env.js";
import type { Logger } from "./config/logger.js";
import { createSecretBox } from "./lib/secret-box.js";
import { createAccountRepository } from "./modules/account/account.repository.js";
import { createAccountService, type AccountService } from "./modules/account/account.service.js";
import { createAuth, type Auth } from "./modules/auth/auth.js";
import type { ComposeService } from "./modules/compose/compose.service.js";
import { sendOverSmtp } from "./modules/compose/smtp-sender.js";
import { createContactsRepository } from "./modules/contacts/contacts.repository.js";
import {
  createContactsService,
  type ContactsService,
} from "./modules/contacts/contacts.service.js";
import { createSuggestionsRepository } from "./modules/contacts/suggestions.repository.js";
import { createDevicesRepository } from "./modules/devices/devices.repository.js";
import { createDomainsRepository } from "./modules/domains/domains.repository.js";
import { createDomainsService, type DomainsService } from "./modules/domains/domains.service.js";
import { createAuthEmails } from "./modules/email/auth-emails.js";
import { canSendEmail, createMailer } from "./modules/email/create-mailer.js";
import { createSafeMailer } from "./modules/email/safe-mailer.js";
import { createUserEmails } from "./modules/email/user-emails.js";
import { createEventsService, type EventsService } from "./modules/events/events.service.js";
import { openInbox } from "./modules/events/open-inbox.js";
import { createSharedWatchers } from "./modules/events/shared-watchers.js";
import { createFiltersService, type FiltersService } from "./modules/filters/filters.service.js";
import { createSieveScriptStore } from "./modules/filters/script-store.js";
import { createFoldersService, type FoldersService } from "./modules/folders/folders.service.js";
import { createHealthRepository } from "./modules/health/health.repository.js";
import { createHealthService, type HealthService } from "./modules/health/health.service.js";
import { createInboxService, type InboxService } from "./modules/inbox/inbox.service.js";
import {
  createInvitationsService,
  type InvitationsService,
} from "./modules/invitations/invitations.service.js";
import { createMailAccounts } from "./modules/mail/mail-accounts.js";
import { createImapMailStore } from "./modules/mail/mail-store.js";
import { createMailService, type MailService } from "./modules/mail/mail.service.js";
import { checkMailLogin } from "./modules/mailboxes/check-mail-login.js";
import { createMailboxesRepository } from "./modules/mailboxes/mailboxes.repository.js";
import {
  createMailboxesService,
  type MailboxesService,
} from "./modules/mailboxes/mailboxes.service.js";
import { createPreferencesRepository } from "./modules/preferences/preferences.repository.js";
import {
  createPreferencesService,
  type PreferencesService,
} from "./modules/preferences/preferences.service.js";
import { createPush } from "./modules/push/create-push.js";
import type { PushService } from "./modules/push/push.service.js";
import type { ScheduledService } from "./modules/scheduled/scheduled.service.js";
import { createSending } from "./modules/scheduled/create-sending.js";
import type { Scheduler } from "./modules/scheduled/scheduler.js";
import { createAccountFiles } from "./modules/server-accounts/account-files.js";
import {
  createServerAccountsService,
  type ServerAccountsService,
} from "./modules/server-accounts/server-accounts.service.js";
import { generateSetupCode } from "./modules/setup/setup-code.js";
import { createSetupRepository } from "./modules/setup/setup.repository.js";
import { createSetupService, type SetupService } from "./modules/setup/setup.service.js";
import { createTemplatesRepository } from "./modules/templates/templates.repository.js";
import {
  createTemplatesService,
  type TemplatesService,
} from "./modules/templates/templates.service.js";
import { postOneClick } from "./modules/unsubscribe/post-one-click.js";
import {
  createUnsubscribeService,
  type UnsubscribeService,
} from "./modules/unsubscribe/unsubscribe.service.js";
import { createUpdates, type UpdatesService } from "./modules/updates/create-updates.js";
import { createInviteLinks } from "./modules/users/invite-link.js";
import { createUsersRepository } from "./modules/users/users.repository.js";
import { createUsersService, type UsersService } from "./modules/users/users.service.js";

export interface Services {
  account: AccountService;
  auth: Auth;
  compose: ComposeService;
  contacts: ContactsService;
  domains: DomainsService;
  events: EventsService;
  filters: FiltersService;
  folders: FoldersService;
  health: HealthService;
  inbox: InboxService;
  invitations: InvitationsService;
  mail: MailService;
  mailboxes: MailboxesService;
  preferences: PreferencesService;
  push: PushService;
  scheduled: ScheduledService;
  scheduler: Scheduler;
  serverAccounts: ServerAccountsService;
  setup: SetupService;
  templates: TemplatesService;
  unsubscribe: UnsubscribeService;
  updates: UpdatesService;
  users: UsersService;
}

export type { Connections };

export function createServices(
  db: Database,
  env: Env,
  logger: Logger,
  connections: Partial<Connections> = {},
): Services {
  const directMailer = connections.mailer ?? createMailer(env, logger);
  const mailer = createSafeMailer(directMailer, logger);
  const account = createAccountRepository(db);
  const emails = createAuthEmails(mailer, env);
  const auth = createAuth(db, env, {
    emails,
    devices: createDevicesRepository(db),
    accounts: account,
  });
  const domains = createDomainsRepository(db);
  const mailboxes = createMailboxesRepository(db);
  const passwords = createSecretBox(env.AUTH_SECRET, "mailbox-passwords");
  const accounts = createMailAccounts({ mailboxes, passwords });
  const suggestions = createSuggestionsRepository(db);
  const store = connections.mailStore ?? createImapMailStore();

  const filters = createFiltersService({
    accounts,
    store: connections.scriptStore ?? createSieveScriptStore(),
  });

  const watchers = createSharedWatchers(connections.openInbox ?? openInbox);
  const sending = createSending({
    db,
    accounts,
    store,
    sendRaw: connections.sendRaw ?? sendOverSmtp,
    remember: (mailboxId, people) => suggestions.remember(mailboxId, people),
    logger,
  });

  const mailboxesService = createMailboxesService({
    repository: mailboxes,
    domains,
    passwords,
    checkLogin: connections.checkLogin ?? checkMailLogin,
  });

  return {
    account: createAccountService({ repository: account, emails, canEmail: canSendEmail(env) }),
    auth,
    compose: sending.compose,
    contacts: createContactsService({
      contacts: createContactsRepository(db),
      suggestions,
      mailboxes,
    }),
    domains: createDomainsService(domains),
    events: createEventsService({
      mailboxes,
      accounts,
      watchers,
    }),
    filters,
    folders: createFoldersService({ accounts, store, filters, logger }),
    health: createHealthService(createHealthRepository(db)),
    inbox: createInboxService({ mailboxes, accounts, store }),
    invitations: createInvitationsService({ accounts, store, compose: sending.compose, logger }),
    mail: createMailService({ accounts, store }),
    mailboxes: mailboxesService,
    preferences: createPreferencesService(createPreferencesRepository(db)),
    push: createPush({
      db,
      folder: env.FIREBASE_DIR,
      accounts,
      store,
      watchers,
      logger,
      createSender: connections.createPushSender,
    }),
    scheduled: sending.scheduled,
    scheduler: sending.scheduler,
    serverAccounts: createServerAccountsService({
      files: createAccountFiles(env.MAILSERVER_CONFIG_DIR),
      domains,
      repository: mailboxes,
      mailboxes: mailboxesService,
      waits: connections.accountWaits,
    }),
    setup: createSetupService(createSetupRepository(db), env.SETUP_TOKEN ?? generateSetupCode()),
    templates: createTemplatesService(createTemplatesRepository(db), mailboxes),
    unsubscribe: createUnsubscribeService({
      accounts,
      store,
      compose: sending.compose,
      postOneClick: connections.postOneClick ?? postOneClick,
    }),
    updates: createUpdates({ db, env, logger, mailer: directMailer, connections }),
    users: createUsersService(
      createUsersRepository(db),
      createInviteLinks(auth, env.APP_URL),
      createUserEmails(mailer, env),
    ),
  };
}
