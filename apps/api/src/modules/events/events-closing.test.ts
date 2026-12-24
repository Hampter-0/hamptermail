import type { AddressInfo } from "node:net";
import type { SessionUser } from "@hamptermail/shared";
import Fastify from "fastify";
import { expect, it, vi } from "vitest";
import type { Auth } from "../auth/auth.js";
import { registerEventsRoutes } from "./events.routes.js";

const user: SessionUser = {
  id: "jane",
  name: "Jane Doe",
  email: "jane@example.com",
  role: "user",
  twoFactorEnabled: false,
};
const auth = { api: { getSession: () => Promise.resolve({ user }) } } as unknown as Auth;

it("lets the server close while someone is still connecting", async () => {
  const app = Fastify();
  const stop = vi.fn();
  let finishListening: (stop: () => void) => void = () => undefined;
  const listen = vi.fn(
    () =>
      new Promise<() => void>((resolve) => {
        finishListening = resolve;
      }),
  );
  registerEventsRoutes(app, { listen, close: vi.fn() }, auth);
  await app.listen({ port: 0, host: "127.0.0.1" });
  const { port } = app.server.address() as AddressInfo;
  const request = fetch(`http://127.0.0.1:${String(port)}/api/events`).catch(() => undefined);
  await vi.waitFor(() => {
    expect(listen).toHaveBeenCalled();
  });

  const closed = app.close();
  // The server stopped taking requests, so the streams it had are ended by now.
  await vi.waitFor(() => {
    expect(app.server.listening).toBe(false);
  });
  finishListening(stop);

  await closed;
  await request;
  expect(stop).toHaveBeenCalled();
}, 3000);
