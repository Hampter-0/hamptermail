import { folderQuerySchema } from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import { readerOf } from "../mail/reader-of.js";
import type { UnsubscribeService } from "./unsubscribe.service.js";

const locationSchema = folderQuerySchema.extend({ uid: z.coerce.number().int().positive() });

// Runs inside the mail routes, which check who you are and handle the errors.
export function registerUnsubscribeRoute(scope: FastifyInstance, unsubscribe: UnsubscribeService) {
  scope.post<IdParams>("/messages/:uid/unsubscribe", async (request, reply) => {
    const location = locationSchema.safeParse({ ...(request.query as object), ...request.params });
    if (!location.success) {
      return sendInvalidBody(reply, location.error);
    }
    const { folder, uid } = location.data;
    const result = await unsubscribe.unsubscribe(readerOf(request), folder, uid);
    if (result === "missing") {
      return sendNotFound(reply);
    }
    if (result === "failed") {
      return reply.code(422).send({ message: "The sender didn't accept it", code: "NOT_ACCEPTED" });
    }
    return reply.code(204).send();
  });
}
