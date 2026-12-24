import { addTemplateSchema, updateTemplateSchema } from "@hamptermail/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import {
  isUuid,
  sendForbidden,
  sendInvalidBody,
  sendNotFound,
  type IdParams,
} from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireUser, signedInUser } from "../auth/require-user.js";
import type { TemplateResult, TemplatesService } from "./templates.service.js";

function sendResult(reply: FastifyReply, result: TemplateResult) {
  if (result === "not-found") {
    return sendNotFound(reply);
  }
  if (result === "forbidden") {
    return sendForbidden(reply);
  }
  return reply.code(204).send();
}

export function registerTemplatesRoutes(
  app: FastifyInstance,
  templates: TemplatesService,
  auth: Auth,
) {
  const signedIn = { preHandler: requireUser(auth) };

  app.get("/api/templates", signedIn, (request) => templates.list(signedInUser(request).id));

  app.post("/api/templates", signedIn, async (request, reply) => {
    const body = addTemplateSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    return sendResult(reply, await templates.add(signedInUser(request).id, body.data));
  });

  app.put<IdParams>("/api/templates/:id", signedIn, async (request, reply) => {
    const body = updateTemplateSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const { id } = request.params;
    if (!isUuid(id)) {
      return sendNotFound(reply);
    }
    return sendResult(reply, await templates.update(signedInUser(request).id, id, body.data));
  });

  app.delete<IdParams>("/api/templates/:id", signedIn, async (request, reply) => {
    const { id } = request.params;
    if (!isUuid(id)) {
      return sendNotFound(reply);
    }
    return sendResult(reply, await templates.remove(signedInUser(request).id, id));
  });
}
