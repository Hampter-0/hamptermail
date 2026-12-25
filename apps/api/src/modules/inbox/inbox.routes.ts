import { inboxQuerySchema } from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import { sendInvalidBody } from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireUser, signedInUser } from "../auth/require-user.js";
import type { InboxService } from "./inbox.service.js";

export function registerInboxRoutes(app: FastifyInstance, inbox: InboxService, auth: Auth) {
  app.get("/api/inbox", { preHandler: requireUser(auth) }, (request, reply) => {
    const query = inboxQuerySchema.safeParse(request.query);
    if (!query.success) {
      return sendInvalidBody(reply, query.error);
    }
    return inbox.list(signedInUser(request).id, query.data);
  });
}
