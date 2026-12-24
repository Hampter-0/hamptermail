import { connectImap, type MailAccount } from "../mail/imap-pool.js";

export interface OpenInbox {
  close: () => void;
}

interface InboxHandlers {
  onChange: () => void;
  // The connection is gone, without anyone closing it here.
  onLost: () => void;
}

export type OpenInboxFn = (account: MailAccount, handlers: InboxHandlers) => Promise<OpenInbox>;

const IDLE_OPTIONS = {
  // Nothing else uses this connection, so start listening right away.
  autoIdleDelay: 100,
  // Routers forget quiet connections, so say something now and then.
  maxIdleTime: 4 * 60_000,
};

// A connection of its own that only listens (IMAP IDLE).
export const openInbox: OpenInboxFn = async (account, { onChange, onLost }) => {
  const client = await connectImap(account, IDLE_OPTIONS);
  let isClosing = false;
  client.on("close", () => {
    if (!isClosing) {
      onLost();
    }
  });
  function close() {
    isClosing = true;
    client.close();
  }

  try {
    await client.mailboxOpen("INBOX", { readOnly: true });
  } catch (error) {
    close();
    throw error;
  }
  client.on("exists", onChange);
  client.on("expunge", onChange);
  client.on("flags", onChange);
  return { close };
};
