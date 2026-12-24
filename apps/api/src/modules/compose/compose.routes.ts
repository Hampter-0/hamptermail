import {
  copyAttachmentsSchema,
  folderQuerySchema,
  outgoingMessageSchema,
} from "@hamptermail/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import { attachmentHeaders } from "../mail/attachment-headers.js";
import { readerOf } from "../mail/reader-of.js";
import type { ComposeService } from "./compose.service.js";
import { registerUploadRoute } from "./upload.route.js";

// A quoted newsletter can be long.
const MESSAGE_LIMIT = { bodyLimit: 10_000_000 };

const sendSchema = outgoingMessageSchema.refine(
  ({ to, cc, bcc }) => to.length + cc.length + bcc.length > 0,
  "Add at least one recipient",
);
const uidSchema = z.coerce.number().int().positive();

type SubParams = IdParams & { Params: { item: string } };

function folderOf(request: FastifyRequest<IdParams>) {
  return folderQuerySchema.safeParse(request.query);
}

// Runs inside the mail routes, which check who you are and handle the errors.
export function registerComposeRoutes(scope: FastifyInstance, compose: ComposeService) {
  scope.addHook("onClose", () => compose.close());

  scope.post<IdParams>("/send", MESSAGE_LIMIT, async (request, reply) => {
    const message = sendSchema.safeParse(request.body);
    if (!message.success) {
      return sendInvalidBody(reply, message.error);
    }
    const sent = await compose.send(readerOf(request), message.data);
    return sent ?? sendNotFound(reply);
  });

  scope.post<IdParams>("/drafts", MESSAGE_LIMIT, async (request, reply) => {
    const message = outgoingMessageSchema.safeParse(request.body);
    if (!message.success) {
      return sendInvalidBody(reply, message.error);
    }
    const saved = await compose.saveDraft(readerOf(request), message.data);
    return saved ?? sendNotFound(reply);
  });

  scope.delete<SubParams>("/drafts/:item", async (request, reply) => {
    const uid = uidSchema.safeParse(request.params.item);
    if (!uid.success) {
      return sendInvalidBody(reply, uid.error);
    }
    if (!(await compose.removeDraft(readerOf(request), uid.data))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });

  scope.post<IdParams>("/uploads/copy", async (request, reply) => {
    const query = folderOf(request);
    const body = copyAttachmentsSchema.safeParse(request.body);
    if (!query.success) {
      return sendInvalidBody(reply, query.error);
    }
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const { uid, parts } = body.data;
    const copies = await compose.copyAttachments(readerOf(request), query.data.folder, uid, parts);
    return copies ?? sendNotFound(reply);
  });

  scope.get<SubParams>("/uploads/:item", async (request, reply) => {
    const file = await compose.readUpload(readerOf(request), request.params.item);
    if (!file) {
      return sendNotFound(reply);
    }
    return reply.headers(attachmentHeaders(file)).send(file.content);
  });

  registerUploadRoute(scope, compose);
}
