import { PassThrough } from "node:stream";
import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireUser, signedInUser } from "../auth/require-user.js";
import type { EventsService } from "./events.service.js";

const HEADERS = {
  "content-type": "text/event-stream",
  "cache-control": "no-store",
  // nginx would hold everything back otherwise.
  "x-accel-buffering": "no",
};
// Proxies hang up on connections that stay quiet for a minute. Not more often than needed, because
// each one wakes up the phones that listen.
const HEARTBEAT_MS = 45_000;
// The browser connects again by itself, and then we look again at who may see what.
const MAX_STREAM_MS = 15 * 60_000;

export function registerEventsRoutes(app: FastifyInstance, events: EventsService, auth: Auth) {
  const streams = new Set<PassThrough>();
  let isClosing = false;

  // Before closing, because the server waits for open requests.
  app.addHook("preClose", () => {
    isClosing = true;
    for (const stream of streams) {
      stream.end();
    }
    events.close();
  });

  app.get("/api/events", { preHandler: requireUser(auth) }, async (request, reply) => {
    const stream = new PassThrough();
    const stop = await events.listen(signedInUser(request).id, (event) => {
      stream.write(`event: mail\ndata: ${JSON.stringify(event)}\n\n`);
    });
    const heartbeat = setInterval(() => stream.write(":\n\n"), HEARTBEAT_MS);
    const timeLimit = setTimeout(() => stream.end(), MAX_STREAM_MS);
    streams.add(stream);
    stream.on("close", () => {
      stop();
      clearInterval(heartbeat);
      clearTimeout(timeLimit);
      streams.delete(stream);
    });
    if (isClosing || reply.raw.destroyed) {
      // They left, or we stopped, while we were looking up their mailboxes.
      stream.destroy();
      reply.raw.destroy();
      return reply;
    }
    // Something to send, so the browser knows right away that it's connected.
    stream.write("retry: 3000\n\n");
    return reply.headers(HEADERS).send(stream);
  });
}
