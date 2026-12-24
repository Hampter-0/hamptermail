import { createDatabase } from "@hamptermail/db";
import { parseEnv } from "./config/env.js";
import { createLogger } from "./config/logger.js";
import { createRescueRepository } from "./modules/rescue/rescue.repository.js";
import { createCommands } from "./modules/rescue/run-command.js";
import { createInviteLinks } from "./modules/users/invite-link.js";
import { createServices } from "./services.js";

const LINK_HOURS = 1;

const env = parseEnv(process.env);
const database = createDatabase(env.DATABASE_URL);
const { auth } = createServices(database.db, env, createLogger(env));
const runCommand = createCommands({
  repository: createRescueRepository(database.db),
  createPasswordLink: createInviteLinks(auth, env.APP_URL, LINK_HOURS),
});

const { ok, text } = await runCommand(process.argv.slice(2));
await database.close();
// Said out loud, so a timer somewhere can't keep it running.
process.stdout.write(`${text}\n`, () => process.exit(Number(!ok)));
