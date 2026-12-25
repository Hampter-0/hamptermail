import type { ComposeService } from "../compose/compose.service.js";
import type { MailAccounts, MailReader } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";
import type { PostOneClick } from "./post-one-click.js";

export type UnsubscribeResult = "done" | "failed" | "missing";

export interface UnsubscribeService {
  unsubscribe: (reader: MailReader, folder: string, uid: number) => Promise<UnsubscribeResult>;
}

interface UnsubscribeDeps {
  accounts: MailAccounts;
  store: Pick<MailStore, "readMessage">;
  compose: Pick<ComposeService, "send">;
  postOneClick: PostOneClick;
}

const NO_THREAD = { inReplyTo: null, references: [], original: null, draftUid: null };

function toHtml(text: string) {
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<p>${escaped}</p>`;
}

export function createUnsubscribeService({
  accounts,
  store,
  compose,
  postOneClick,
}: UnsubscribeDeps): UnsubscribeService {
  return {
    unsubscribe: async (reader, folder, uid) => {
      // It speaks for the mailbox, just like sending does.
      const account = await accounts.find(reader, "canSend");
      const message = account && (await store.readMessage(account, folder, uid));
      // Read again here, so the browser can't make us visit some other address.
      const option = message?.unsubscribe;
      if (!option) {
        return "missing";
      }
      if (option.kind === "click") {
        if (await postOneClick(option.url)) {
          return "done";
        }
        return "failed";
      }
      if (option.kind === "mail" && message.unsubscribeMail) {
        const { address, subject, body } = message.unsubscribeMail;
        const to = [{ name: "", address }];
        const html = toHtml(body || subject);
        await compose.send(reader, {
          to,
          cc: [],
          bcc: [],
          subject,
          html,
          uploadIds: [],
          ...NO_THREAD,
        });
        return "done";
      }
      return "missing";
    },
  };
}
