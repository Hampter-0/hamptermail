import { sessionUserSchema, type SessionUser } from "@hamptermail/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { Auth } from "./auth.js";
import { toFetchHeaders } from "./fetch-headers.js";

const signedInUsers = new WeakMap<FastifyRequest, SessionUser>();

export function requireUser(auth: Auth) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const session = await auth.api.getSession({ headers: toFetchHeaders(request.headers) });
    if (!session) {
      return reply.code(401).send({ message: "Sign in first" });
    }
    signedInUsers.set(request, sessionUserSchema.parse(session.user));
  };
}

export function requireAdmin(auth: Auth) {
  const signedIn = requireUser(auth);
  return async (request: FastifyRequest, reply: FastifyReply) => {
    await signedIn(request, reply);
    if (reply.sent) {
      return;
    }
    if (signedInUser(request).role !== "admin") {
      return reply.code(403).send({ message: "Only an admin can do this" });
    }
  };
}

// Only works in a route guarded by requireUser or requireAdmin.
export function signedInUser(request: FastifyRequest) {
  const user = signedInUsers.get(request);
  if (!user) {
    throw new Error("signedInUser() used on a route without a guard");
  }
  return user;
}
