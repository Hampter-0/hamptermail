import type { ChangeFlagsInput, MoveTarget } from "@hamptermail/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { changeFlags, deleteForever, moveMessages, type FolderLocation } from "../mail.api.js";
import { changeInLists, changeOpenMessages, removeFromLists } from "../mail-cache.js";
import { mailKeys } from "./mail-keys.js";

export interface MailNotice {
  text: string;
  // Puts the messages back where they came from.
  undo?: () => void;
}

interface MoveInput {
  uids: number[];
  target: MoveTarget;
  // What to call the folder in the notice.
  label: string;
}

function countText(count: number) {
  if (count === 1) {
    return "message";
  }
  return `${String(count)} messages`;
}

// Everything you can do with the messages of one folder. onGone hears which ones left it.
export function useMailActions(location: FolderLocation, onGone: (uids: number[]) => void) {
  const client = useQueryClient();
  const [notice, setNotice] = useState<MailNotice>();

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: mailKeys.mailboxLists(location.mailboxId) }),
      client.invalidateQueries({ queryKey: mailKeys.folders(location.mailboxId) }),
      client.invalidateQueries({ queryKey: mailKeys.conversations(location.mailboxId) }),
    ]);
  }

  // Shows the result right away instead of waiting for the mail server.
  async function takeAway(uids: number[]) {
    setNotice(undefined);
    onGone(uids);
    await client.cancelQueries({ queryKey: mailKeys.lists(location) });
    await client.cancelQueries({ queryKey: mailKeys.searches(location.mailboxId) });
    removeFromLists(client, location, uids);
  }

  const flags = useMutation({
    mutationFn: ({ uids, change }: { uids: number[]; change: ChangeFlagsInput }) =>
      changeFlags(location, uids, change),
    onMutate: ({ uids, change }) => {
      changeInLists(client, location, uids, change);
      changeOpenMessages(client, location, uids, change);
    },
    onError: async (_error, { uids }) => {
      setNotice({ text: "Could not change that. Try again." });
      for (const uid of uids) {
        await client.invalidateQueries({ queryKey: mailKeys.message({ ...location, uid }) });
      }
      await refresh();
    },
    onSuccess: () => client.invalidateQueries({ queryKey: mailKeys.folders(location.mailboxId) }),
  });

  const undo = useMutation({
    mutationFn: ({ from, uids, folder }: { from: string; uids: number[]; folder: string }) =>
      moveMessages({ mailboxId: location.mailboxId, folder: from }, uids, { folder }),
    onMutate: () => {
      setNotice(undefined);
    },
    onError: () => {
      setNotice({ text: "Could not put it back." });
    },
    onSettled: refresh,
  });

  const move = useMutation({
    mutationFn: ({ uids, target }: MoveInput) => moveMessages(location, uids, target),
    onMutate: ({ uids }) => takeAway(uids),
    onSuccess: (moved, { uids, label }) => {
      const text = `Moved ${countText(uids.length)} to ${label}.`;
      if (moved.uids.length === 0) {
        setNotice({ text });
        return;
      }
      setNotice({
        text,
        undo: () => {
          undo.mutate({ from: moved.folder, uids: moved.uids, folder: location.folder });
        },
      });
    },
    onError: () => {
      setNotice({ text: "Could not move that. Try again." });
    },
    onSettled: refresh,
  });

  return {
    notice,
    notify: (text: string) => {
      setNotice({ text });
    },
    refresh,
    dismissNotice: () => {
      setNotice(undefined);
    },
    changeFlags: (uids: number[], change: ChangeFlagsInput) => {
      flags.mutate({ uids, change });
    },
    move: (uids: number[], target: MoveTarget, label: string) => {
      move.mutate({ uids, target, label });
    },
    deleteForever: async (uids: number[]) => {
      await deleteForever(location, uids);
      await takeAway(uids);
      await refresh();
    },
  };
}

export type MailActions = ReturnType<typeof useMailActions>;
