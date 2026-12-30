import type { Database } from "@hamptermail/db";
import type { Connections } from "../../connections.js";
import type { Env } from "../../config/env.js";
import type { Logger } from "../../config/logger.js";
import { APP_VERSION } from "../../config/version.js";
import { canSendEmail } from "../email/create-mailer.js";
import type { Mailer } from "../email/mailer.js";
import { createUpdateEmails } from "../email/update-emails.js";
import { createFindLatestVersion } from "./find-latest-version.js";
import { createUpdatesRepository } from "./updates.repository.js";
import { createUpdatesService } from "./updates.service.js";

export type { UpdatesService } from "./updates.service.js";

interface UpdatesParts {
  db: Database;
  env: Env;
  // Not the safe one: it has to know when an email failed, to try again.
  mailer: Mailer;
  connections: Partial<Connections>;
  logger: Logger;
}

export function createUpdates({ db, env, mailer, connections, logger }: UpdatesParts) {
  return createUpdatesService({
    repository: createUpdatesRepository(db),
    emails: createUpdateEmails(mailer, env, APP_VERSION),
    findLatest: connections.findLatestVersion ?? createFindLatestVersion(),
    current: APP_VERSION,
    isAutomatic: env.UPDATE_CHECK,
    canEmail: canSendEmail(env),
    logger,
  });
}
