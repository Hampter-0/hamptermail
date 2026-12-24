import type { MyMailbox, OutgoingMessage, SentMessage } from "@hamptermail/shared";
import { useEffect, useState } from "react";
import type { MailActions } from "../../mail/hooks/useMailActions.js";
import { parseAddresses } from "../addresses.js";
import type { ComposeFields, ComposeStart } from "../compose-start.js";
import { removeDraft, saveDraft, sendMessage } from "../compose.api.js";
import { sendProblemText } from "../problem-text.js";
import { joinQuote } from "../quote.js";
import { useDraftSaver } from "./useDraftSaver.js";
import { useUploads, type UploadItem } from "./useUploads.js";

interface ComposerOptions {
  mailbox: MyMailbox;
  start: ComposeStart;
  actions: MailActions;
  onClose: () => void;
}

function toMessage(
  fields: ComposeFields,
  items: UploadItem[],
  start: ComposeStart,
): OutgoingMessage {
  const html = joinQuote(fields.html, fields.quote);
  const files = items.flatMap(({ upload }) => upload?.id ?? []);
  return {
    to: parseAddresses(fields.to).valid,
    cc: parseAddresses(fields.cc).valid,
    bcc: parseAddresses(fields.bcc).valid,
    subject: fields.subject,
    html,
    uploadIds: [...files, ...start.imageIds.filter((id) => html.includes(id))],
    ...start.thread,
    draftUid: null,
  };
}

function recipientProblem({ to, cc, bcc }: ComposeFields) {
  const { valid, invalid } = parseAddresses([to, cc, bcc].filter(Boolean).join(","));
  if (invalid.length > 0) {
    return `This isn't an email address: ${invalid.join(", ")}`;
  }
  if (valid.length === 0) {
    return "Add someone to send this to.";
  }
  return undefined;
}

function sentText({ rejected, savedToSent }: SentMessage) {
  if (rejected.length > 0) {
    return `Sent, but the mail server refused ${rejected.join(", ")}.`;
  }
  if (!savedToSent) {
    return "Sent, but there is no copy in Sent.";
  }
  return "Message sent.";
}

export function useComposer({ mailbox, start, actions, onClose }: ComposerOptions) {
  const [fields, setFields] = useState(start.fields);
  const [problem, setProblem] = useState<string>();
  const [isSending, setIsSending] = useState(false);
  const uploads = useUploads(mailbox.id, start.uploads);
  const [startItems] = useState(uploads.items);
  const { status, saver } = useDraftSaver({
    draftUid: start.draftUid,
    save: async (message) => {
      const uid = await saveDraft(mailbox.id, message);
      void actions.refresh();
      return uid;
    },
    onSavedLate: () => {
      actions.notify("Saved in Drafts.");
    },
  });

  useEffect(() => {
    if (fields !== start.fields || uploads.items !== startItems) {
      saver.changed(toMessage(fields, uploads.items, start));
    }
  }, [fields, uploads.items, start, startItems, saver]);

  async function send() {
    const wrong = recipientProblem(fields);
    setProblem(wrong);
    if (wrong || isSending || uploads.isUploading) {
      return;
    }
    setIsSending(true);
    const message = toMessage(fields, uploads.items, start);
    try {
      const draftUid = await saver.stop();
      const sent = await sendMessage(mailbox.id, { ...message, draftUid });
      actions.notify(sentText(sent));
      onClose();
      void actions.refresh();
    } catch (error) {
      setProblem(sendProblemText(error));
      setIsSending(false);
      // Nothing was sent, so keep it as a draft.
      saver.changed(message);
    }
  }

  async function discard() {
    const draftUid = await saver.stop();
    if (draftUid) {
      await removeDraft(mailbox.id, draftUid);
      void actions.refresh();
    }
    onClose();
  }

  return {
    fields,
    change: (update: Partial<ComposeFields>) => {
      setFields((current) => ({ ...current, ...update }));
    },
    uploads,
    status,
    problem,
    isSending,
    send,
    discard,
  };
}
