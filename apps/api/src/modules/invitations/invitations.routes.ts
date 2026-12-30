import { answerInvitationSchema, folderQuerySchema } from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import { readerOf } from "../mail/reader-of.js";
import type { InvitationsService } from "./invitations.service.js";

const locationSchema = folderQuerySchema.extend({ uid: z.coerce.number().int().positive() });

// Runs inside the mail routes, which check who you are and handle the errors.
export function registerInvitationRoute(scope: FastifyInstance, invitations: InvitationsService) {
  scope.post<IdParams>("/messages/:uid/invitation", async (request, reply) => {
    const location = locationSchema.safeParse({ ...(request.query as object), ...request.params });
    if (!location.success) {
      return sendInvalidBody(reply, location.error);
    }
    const body = answerInvitationSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const { folder, uid } = location.data;
    if (!(await invitations.answer(readerOf(request), folder, uid, body.data.answer))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });
}
