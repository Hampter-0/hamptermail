import { changeFlagsSchema, folderQuerySchema, listMessagesQuerySchema } from "@hamptermail/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { isUuid, sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireUser, signedInUser } from "../auth/require-user.js";
import { attachmentHeaders } from "./attachment-headers.js";
import type { MailService } from "./mail.service.js";
import { MailboxUnavailableError } from "./mailbox-unavailable-error.js";

const messageSchema = folderQuerySchema.extend({ uid: z.coerce.number().int().positive() });
const attachmentSchema = messageSchema.extend({ part: z.string().regex(/^\d+(\.\d+)*$/) });

function readerOf(request: FastifyRequest<IdParams>) {
  return { mailboxId: request.params.id, userId: signedInUser(request).id };
}

function locationOf(request: FastifyRequest<IdParams>) {
  return { ...(request.query as object), ...request.params };
}

export function registerMailRoutes(app: FastifyInstance, mail: MailService, auth: Auth) {
  app.addHook("onClose", () => {
    mail.close();
  });

  // In a scope of its own, so the hooks and error handler only apply to these routes.
  void app.register(
    (scope, _options, done) => {
      scope.addHook("preHandler", requireUser(auth));
      scope.addHook<IdParams>("preHandler", async (request, reply) => {
        if (!isUuid(request.params.id)) {
          return sendNotFound(reply);
        }
      });
      scope.setErrorHandler((error, _request, reply) => {
        if (error instanceof MailboxUnavailableError) {
          return reply.code(502).send({ message: error.message, code: error.reason });
        }
        return reply.send(error);
      });

      scope.get<IdParams>("/folders", async (request, reply) => {
        const folders = await mail.listFolders(readerOf(request));
        return folders ?? sendNotFound(reply);
      });

      scope.get<IdParams>("/messages", async (request, reply) => {
        const query = listMessagesQuerySchema.safeParse(request.query);
        if (!query.success) {
          return sendInvalidBody(reply, query.error);
        }
        const page = await mail.listMessages(readerOf(request), query.data);
        return page ?? sendNotFound(reply);
      });

      scope.get<IdParams>("/messages/:uid", async (request, reply) => {
        const location = messageSchema.safeParse(locationOf(request));
        if (!location.success) {
          return sendInvalidBody(reply, location.error);
        }
        const { folder, uid } = location.data;
        const message = await mail.readMessage(readerOf(request), folder, uid);
        return message ?? sendNotFound(reply);
      });

      scope.patch<IdParams>("/messages/:uid", async (request, reply) => {
        const location = messageSchema.safeParse(locationOf(request));
        if (!location.success) {
          return sendInvalidBody(reply, location.error);
        }
        const flags = changeFlagsSchema.safeParse(request.body);
        if (!flags.success) {
          return sendInvalidBody(reply, flags.error);
        }
        const { folder, uid } = location.data;
        if (!(await mail.changeFlags(readerOf(request), folder, uid, flags.data))) {
          return sendNotFound(reply);
        }
        return reply.code(204).send();
      });

      scope.get<IdParams>("/messages/:uid/attachments/:part", async (request, reply) => {
        const location = attachmentSchema.safeParse(locationOf(request));
        if (!location.success) {
          return sendInvalidBody(reply, location.error);
        }
        const file = await mail.readAttachment(readerOf(request), location.data);
        if (!file) {
          return sendNotFound(reply);
        }
        return reply.headers(attachmentHeaders(file)).send(file.content);
      });

      done();
    },
    { prefix: "/api/my-mailboxes/:id" },
  );
}
