import {
  linkMailboxSchema,
  saveMailboxAccessSchema,
  saveSignatureSchema,
  updateMailboxSchema,
} from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import {
  isUuid,
  sendForbidden,
  sendInvalidBody,
  sendNotFound,
  type IdParams,
} from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireAdmin, requireUser, signedInUser } from "../auth/require-user.js";
import type { MailboxesService } from "./mailboxes.service.js";

export function registerMailboxesRoutes(
  app: FastifyInstance,
  mailboxes: MailboxesService,
  auth: Auth,
) {
  const adminsOnly = { preHandler: requireAdmin(auth) };

  app.get("/api/my-mailboxes", { preHandler: requireUser(auth) }, (request) =>
    mailboxes.listForUser(signedInUser(request).id),
  );

  app.put<IdParams>(
    "/api/my-mailboxes/:id/signature",
    { preHandler: requireUser(auth) },
    async (request, reply) => {
      const body = saveSignatureSchema.safeParse(request.body);
      if (!body.success) {
        return sendInvalidBody(reply, body.error);
      }
      const { id } = request.params;
      if (!isUuid(id)) {
        return sendNotFound(reply);
      }
      const userId = signedInUser(request).id;
      const result = await mailboxes.setSignature(id, userId, body.data.html);
      if (result === "not-found") {
        return sendNotFound(reply);
      }
      if (result === "forbidden") {
        return sendForbidden(reply);
      }
      return reply.code(204).send();
    },
  );

  app.get("/api/mailboxes", adminsOnly, () => mailboxes.list());

  app.post("/api/mailboxes", adminsOnly, async (request, reply) => {
    const body = linkMailboxSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const result = await mailboxes.link(body.data, signedInUser(request).id);
    if (result !== "ok") {
      return reply.code(422).send({ message: "Could not link the mailbox", code: result });
    }
    return reply.code(201).send();
  });

  app.put<IdParams>("/api/mailboxes/:id", adminsOnly, async (request, reply) => {
    const body = updateMailboxSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    if (!isUuid(request.params.id)) {
      return sendNotFound(reply);
    }
    const result = await mailboxes.update(request.params.id, body.data);
    if (result === "not-found") {
      return sendNotFound(reply);
    }
    if (result !== "ok") {
      return reply.code(422).send({ message: "Could not save the mailbox", code: result });
    }
    return reply.code(204).send();
  });

  app.put<IdParams>("/api/mailboxes/:id/access", adminsOnly, async (request, reply) => {
    const body = saveMailboxAccessSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const { id } = request.params;
    if (!isUuid(id) || !(await mailboxes.setAccess(id, body.data.access))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });

  app.delete<IdParams>("/api/mailboxes/:id", adminsOnly, async (request, reply) => {
    const { id } = request.params;
    if (!isUuid(id) || !(await mailboxes.remove(id))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });
}
