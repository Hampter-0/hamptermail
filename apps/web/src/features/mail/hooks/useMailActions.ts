import type { ChangeFlagsInput, MoveTarget } from "@hamptermail/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { changeFlags, deleteForever, moveMessages, type FolderLocation } from "../mail.api.js";
import { changeInLists, changeOpenMessages, removeFromLists } from "../mail-cache.js";
import { refreshMailbox } from "../refresh-mailbox.js";
import { mailKeys } from "./mail-keys.js";

export interface MailNotice {
  text: string;
  // Puts the messages back where they came from.
  undo?: () => void;
}

// Every action remembers where it was for. By the time it's done, you can be in another mailbox.
interface FlagsInput {
  location: FolderLocation;
  uids: number[];
  change: ChangeFlagsInput;
}

interface MoveInput {
  location: FolderLocation;
  uids: number[];
  target: MoveTarget;
  // What to call the folder in the notice.
  label: string;
}

interface UndoInput {
  // Where they came from.
  location: FolderLocation;
  from: string;
  uids: number[];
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

  async function refresh(place = location) {
    await refreshMailbox(client, place.mailboxId);
  }

  // Shows the result right away instead of waiting for the mail server.
  async function takeAway(uids: number[]) {
    setNotice(undefined);
    onGone(uids);
    await client.cancelQueries({ queryKey: mailKeys.lists(location) });
    await client.cancelQueries({ queryKey: mailKeys.searches(location.mailboxId) });
    await client.cancelQueries({ queryKey: mailKeys.inboxes });
    removeFromLists(client, location, uids);
  }

  const flags = useMutation({
    mutationFn: (input: FlagsInput) => changeFlags(input.location, input.uids, input.change),
    onMutate: (input) => {
      changeInLists(client, input.location, input.uids, input.change);
      changeOpenMessages(client, input.location, input.uids, input.change);
    },
    onError: async (_error, input) => {
      setNotice({ text: "Could not change that. Try again." });
      for (const uid of input.uids) {
        await client.invalidateQueries({ queryKey: mailKeys.message({ ...input.location, uid }) });
      }
      await refresh(input.location);
    },
    onSuccess: (_result, input) =>
      client.invalidateQueries({ queryKey: mailKeys.folders(input.location.mailboxId) }),
  });

  const undo = useMutation({
    mutationFn: (input: UndoInput) =>
      moveMessages({ mailboxId: input.location.mailboxId, folder: input.from }, input.uids, {
        folder: input.location.folder,
      }),
    onMutate: () => {
      setNotice(undefined);
    },
    onError: () => {
      setNotice({ text: "Could not put it back." });
    },
    onSettled: (_result, _error, input) => refresh(input.location),
  });

  const move = useMutation({
    mutationFn: (input: MoveInput) => moveMessages(input.location, input.uids, input.target),
    onMutate: ({ uids }) => takeAway(uids),
    onSuccess: (moved, input) => {
      const text = `Moved ${countText(input.uids.length)} to ${input.label}.`;
      if (moved.uids.length === 0) {
        setNotice({ text });
        return;
      }
      setNotice({
        text,
        undo: () => {
          undo.mutate({ location: input.location, from: moved.folder, uids: moved.uids });
        },
      });
    },
    onError: () => {
      setNotice({ text: "Could not move that. Try again." });
    },
    onSettled: (_result, _error, input) => refresh(input.location),
  });

  return {
    notice,
    notify: (text: string) => {
      setNotice({ text });
    },
    refresh: () => refresh(),
    dismissNotice: () => {
      setNotice(undefined);
    },
    changeFlags: (uids: number[], change: ChangeFlagsInput) => {
      flags.mutate({ location, uids, change });
    },
    move: (uids: number[], target: MoveTarget, label: string) => {
      move.mutate({ location, uids, target, label });
    },
    deleteForever: async (uids: number[]) => {
      await deleteForever(location, uids);
      await takeAway(uids);
      await refresh();
    },
  };
}

export type MailActions = ReturnType<typeof useMailActions>;
