import type { OutgoingMessage, Upload } from "@hamptermail/shared";
import { failure, type FakeApiState } from "./fake-api.js";

export const fakeUpload: Upload = {
  id: "00000000-0000-4000-8000-0000000000a1",
  name: "notes.txt",
  type: "text/plain",
  size: 5,
};

export function send(state: FakeApiState, body: unknown) {
  if (state.sendProblem) {
    return failure(422, state.sendProblem);
  }
  state.sent.push(body as OutgoingMessage);
  return Response.json({ rejected: [], savedToSent: true });
}

export function waitForHeld(state: FakeApiState, route: string) {
  if (!state.holdsMail || !route.startsWith("GET /api/my-mailboxes/support/held/")) {
    return undefined;
  }
  return new Promise<Response>((resolve) => {
    state.takeBack = () => {
      resolve(failure(422, "TAKEN_BACK"));
    };
  });
}

function takeBack(state: FakeApiState) {
  if (!state.takeBack) {
    return failure(404);
  }
  state.takeBack();
  return new Response(null, { status: 204 });
}

export function respondToCompose(state: FakeApiState, action: string, body: unknown) {
  if (action === "POST /send") {
    return send(state, body);
  }
  if (action === "POST /held") {
    state.held = body;
    return new Response(null, { status: 202 });
  }
  if (action.startsWith("DELETE /held/")) {
    return takeBack(state);
  }
  if (action === "POST /drafts") {
    state.drafts.push(body as OutgoingMessage);
    return Response.json({ draftUid: 100 + state.drafts.length });
  }
  if (action === "POST /uploads/copy") {
    const { parts } = body as { parts: string[] };
    return Response.json(parts.map((part) => ({ ...fakeUpload, name: `copy of ${part}` })));
  }
  if (action === "POST /uploads") {
    return Response.json(fakeUpload);
  }
  if (action.startsWith("DELETE /drafts/")) {
    state.removedDraft = action.split("/").at(-1);
    return new Response(null, { status: 204 });
  }
  return undefined;
}
