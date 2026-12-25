import type { MyMailbox, OutgoingMessage } from "@hamptermail/shared";
import { useEffect, useRef, useState } from "react";
import type { MailActions } from "../../mail/hooks/useMailActions.js";
import { useOutbox } from "../../outbox/hooks/useOutbox.js";
import { usePreferences } from "../../preferences/hooks/usePreferences.js";
import { scheduleDraft } from "../../schedule/schedule.api.js";
import { formatSendTime } from "../../schedule/send-times.js";
import { parseAddresses } from "../addresses.js";
import type { ComposeFields, ComposeStart } from "../compose-start.js";
import { removeDraft, saveDraft, sendMessage } from "../compose.api.js";
import { sendProblemText } from "../problem-text.js";
import { joinQuote } from "../quote.js";
import { sentText } from "../sent-text.js";
import { useWarnBeforeLeaving } from "../../../lib/useWarnBeforeLeaving.js";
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

export function useComposer({ mailbox, start, actions, onClose }: ComposerOptions) {
  const outbox = useOutbox();
  const undoSeconds = Number(usePreferences().undoSend);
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

  // You can go to another page while it's being sent, and then there is nothing left to close.
  const isHere = useRef(true);
  useEffect(() => {
    isHere.current = true;
    return () => {
      isHere.current = false;
    };
  }, []);
  function closeIfHere() {
    if (isHere.current) {
      onClose();
    }
  }

  // Until the server has it, closing the browser would stop it.
  useWarnBeforeLeaving(isSending);

  useEffect(() => {
    if (fields !== start.fields || uploads.items !== startItems) {
      saver.changed(toMessage(fields, uploads.items, start));
    }
  }, [fields, uploads.items, start, startItems, saver]);

  // The draft is what you get back when you undo, so without one there is no undo either.
  async function sendWithUndo(message: OutgoingMessage) {
    if (undoSeconds === 0) {
      return false;
    }
    const draftUid = await saver.saveNow(message);
    if (draftUid === null) {
      return false;
    }
    await outbox.send({ mailboxId: mailbox.id, draftUid, message, seconds: undoSeconds });
    return true;
  }

  // Undefined when it isn't ready yet, and then you see why.
  function prepare() {
    const wrong = recipientProblem(fields);
    setProblem(wrong);
    if (wrong || isSending || uploads.isUploading) {
      return undefined;
    }
    setIsSending(true);
    return toMessage(fields, uploads.items, start);
  }

  async function sendLater(time: Date) {
    const message = prepare();
    if (!message) {
      return;
    }
    try {
      const draftUid = await saver.saveNow(message);
      if (draftUid === null) {
        throw new Error("There is no draft to send later");
      }
      await scheduleDraft(mailbox.id, draftUid, time);
      actions.notify(`Goes out ${formatSendTime(time)}. Until then it's in your drafts.`);
      closeIfHere();
      void actions.refresh();
    } catch {
      setProblem("Could not plan this. Try again, or send it now.");
      setIsSending(false);
    }
  }

  async function send() {
    const message = prepare();
    if (!message) {
      return;
    }
    try {
      if (await sendWithUndo(message)) {
        closeIfHere();
        return;
      }
      const draftUid = await saver.stop();
      const sent = await sendMessage(mailbox.id, { ...message, draftUid });
      actions.notify(sentText(sent));
      closeIfHere();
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
    sendLater,
    discard,
  };
}
