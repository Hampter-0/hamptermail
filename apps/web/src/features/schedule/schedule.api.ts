import { scheduledMessageSchema } from "@hamptermail/shared";
import { z } from "zod";
import { ApiError, apiFetch } from "../../lib/api.js";

function url(mailboxId: string, draftUid?: number) {
  const base = `/api/my-mailboxes/${mailboxId}/scheduled`;
  if (draftUid === undefined) {
    return base;
  }
  return `${base}/${String(draftUid)}`;
}

export async function listScheduled(mailboxId: string) {
  const response = await apiFetch(url(mailboxId));
  return z.array(scheduledMessageSchema).parse(await response.json());
}

export async function scheduleDraft(mailboxId: string, draftUid: number, time: Date) {
  await apiFetch(url(mailboxId, draftUid), "PUT", { sendAt: time.toISOString() });
}

// False when it wasn't planned (anymore).
export async function cancelSchedule(mailboxId: string, draftUid: number) {
  try {
    await apiFetch(url(mailboxId, draftUid), "DELETE");
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return false;
    }
    throw error;
  }
}
