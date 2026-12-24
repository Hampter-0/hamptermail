import {
  changeMessagesSchema,
  deleteMessagesSchema,
  folderQuerySchema,
  moveMessagesSchema,
} from "@hamptermail/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import type { MailService } from "./mail.service.js";
import { readerOf } from "./reader-of.js";

const changeSchema = changeMessagesSchema.extend(folderQuerySchema.shape);
const moveSchema = moveMessagesSchema.extend(folderQuerySchema.shape);
const deleteSchema = deleteMessagesSchema.extend(folderQuerySchema.shape);

// The folder is in the address, the messages are in the body.
function inputOf(request: FastifyRequest<IdParams>) {
  return { ...(request.body as object | null), ...(request.query as object) };
}

// What you can do with one or more messages in a folder.
export function registerMailActionRoutes(scope: FastifyInstance, mail: MailService) {
  scope.patch<IdParams>("/messages", async (request, reply) => {
    const input = changeSchema.safeParse(inputOf(request));
    if (!input.success) {
      return sendInvalidBody(reply, input.error);
    }
    const { folder, uids, ...flags } = input.data;
    if (!(await mail.changeFlags(readerOf(request), folder, uids, flags))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });

  scope.post<IdParams>("/messages/move", async (request, reply) => {
    const input = moveSchema.safeParse(inputOf(request));
    if (!input.success) {
      return sendInvalidBody(reply, input.error);
    }
    const { folder, uids, target } = input.data;
    const moved = await mail.moveMessages(readerOf(request), folder, uids, target);
    return moved ?? sendNotFound(reply);
  });

  scope.post<IdParams>("/messages/delete-forever", async (request, reply) => {
    const input = deleteSchema.safeParse(inputOf(request));
    if (!input.success) {
      return sendInvalidBody(reply, input.error);
    }
    const { folder, uids } = input.data;
    if (!(await mail.deleteForever(readerOf(request), folder, uids))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });
}
