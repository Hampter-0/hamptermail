import type { ServerAccountsStatus } from "@hamptermail/shared";
import { Alert } from "../../../components/ui/Alert.js";

const texts: Partial<Record<ServerAccountsStatus, string>> = {
  "not-found":
    "Hamptermail can't find postfix-accounts.cf in the folder of your mail server, so it can't create mailboxes. Check the volume and MAILSERVER_CONFIG_DIR.",
  "read-only":
    "Hamptermail may not change postfix-accounts.cf, so it can't create mailboxes. Make user 1000 the owner of that file on your server.",
};

export function ServerAccountsProblem({ status }: { status: ServerAccountsStatus }) {
  const text = texts[status];
  if (!text) {
    return null;
  }
  return <Alert>{text}</Alert>;
}
