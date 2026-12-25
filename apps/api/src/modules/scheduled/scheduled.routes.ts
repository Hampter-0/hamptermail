import { scheduleSchema } from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import { readerOf } from "../mail/reader-of.js";
import type { ScheduledService } from "./scheduled.service.js";

type DraftParams = IdParams & { Params: { uid: string } };

const uidSchema = z.coerce.number().int().positive();

// Runs inside the mail routes, which check who you are and handle the errors.
export function registerScheduledRoutes(scope: FastifyInstance, scheduled: ScheduledService) {
  scope.get<IdParams>("/scheduled", async (request, reply) => {
    const list = await scheduled.list(readerOf(request));
    return list ?? sendNotFound(reply);
  });

  scope.put<DraftParams>("/scheduled/:uid", async (request, reply) => {
    const uid = uidSchema.safeParse(request.params.uid);
    const body = scheduleSchema.safeParse(request.body);
    if (!uid.success) {
      return sendInvalidBody(reply, uid.error);
    }
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const sendAt = new Date(body.data.sendAt);
    const result = await scheduled.schedule(readerOf(request), uid.data, sendAt);
    if (result === "missing") {
      return sendNotFound(reply);
    }
    if (result === "no-recipients") {
      return reply.code(422).send({ message: "Add at least one recipient", code: "NO_RECIPIENTS" });
    }
    return reply.code(204).send();
  });

  scope.delete<DraftParams>("/scheduled/:uid", async (request, reply) => {
    const uid = uidSchema.safeParse(request.params.uid);
    if (!uid.success) {
      return sendInvalidBody(reply, uid.error);
    }
    if (!(await scheduled.cancel(readerOf(request), uid.data))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });
}
