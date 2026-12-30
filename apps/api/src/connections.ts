import type { SendRaw } from "./modules/compose/smtp-sender.js";
import type { Mailer } from "./modules/email/mailer.js";
import type { OpenInboxFn } from "./modules/events/open-inbox.js";
import type { ScriptStore } from "./modules/filters/script-store.js";
import type { MailStore } from "./modules/mail/mail-store.js";
import type { CheckMailLogin } from "./modules/mailboxes/check-mail-login.js";
import type { FirebaseKey } from "./modules/push/firebase-config.js";
import type { SendPush } from "./modules/push/push-sender.js";
import type { FindLatestVersion } from "./modules/updates/find-latest-version.js";
import type { PostOneClick } from "./modules/unsubscribe/post-one-click.js";

// The parts that talk to other servers, so tests can replace them.
export interface Connections {
  mailer: Mailer;
  checkLogin: CheckMailLogin;
  mailStore: MailStore;
  sendRaw: SendRaw;
  openInbox: OpenInboxFn;
  scriptStore: ScriptStore;
  accountWaits: number[];
  postOneClick: PostOneClick;
  findLatestVersion: FindLatestVersion;
  createPushSender: (key: FirebaseKey) => SendPush;
}
