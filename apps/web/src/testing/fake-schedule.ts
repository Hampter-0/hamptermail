import type { ScheduleInput } from "@hamptermail/shared";
import { failure, type FakeApiState } from "./fake-api.js";

export function respondToSchedule(state: FakeApiState, action: string, body: unknown) {
  const [method, uid] = action.split(" /scheduled/");
  if (uid === undefined) {
    return undefined;
  }
  const draftUid = Number(uid);
  const others = state.scheduled.filter((item) => item.draftUid !== draftUid);
  if (method === "PUT") {
    const { sendAt } = body as ScheduleInput;
    state.scheduled = [...others, { draftUid, sendAt, problem: null }];
    return new Response(null, { status: 204 });
  }
  if (others.length === state.scheduled.length) {
    return failure(404);
  }
  state.scheduled = others;
  return new Response(null, { status: 204 });
}
