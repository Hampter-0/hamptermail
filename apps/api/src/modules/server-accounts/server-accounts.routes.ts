import { changeAccountPasswordSchema, createAccountSchema } from "@hamptermail/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { isUuid, sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireAdmin, signedInUser } from "../auth/require-user.js";
import type { ServerAccountsService } from "./server-accounts.service.js";

function sendResult(reply: FastifyReply, result: string) {
  if (result === "not-found") {
    return sendNotFound(reply);
  }
  if (result !== "ok") {
    return reply.code(422).send({ message: "Could not change the account", code: result });
  }
  return reply.code(204).send();
}

export function registerServerAccountsRoutes(
  app: FastifyInstance,
  accounts: ServerAccountsService,
  auth: Auth,
) {
  const adminsOnly = { preHandler: requireAdmin(auth) };

  app.get("/api/server-accounts", adminsOnly, () => accounts.overview());

  app.post("/api/server-accounts", adminsOnly, async (request, reply) => {
    const body = createAccountSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    if ((await accounts.overview()).status !== "ready") {
      return sendResult(reply, "NOT_READY");
    }
    return sendResult(reply, await accounts.create(body.data, signedInUser(request).id));
  });

  app.put<IdParams>("/api/mailboxes/:id/server-password", adminsOnly, async (request, reply) => {
    const body = changeAccountPasswordSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    if (!isUuid(request.params.id)) {
      return sendNotFound(reply);
    }
    return sendResult(reply, await accounts.changePassword(request.params.id, body.data.password));
  });

  app.delete<IdParams>("/api/mailboxes/:id/server-account", adminsOnly, async (request, reply) => {
    if (!isUuid(request.params.id)) {
      return sendNotFound(reply);
    }
    return sendResult(reply, await accounts.remove(request.params.id));
  });
}
