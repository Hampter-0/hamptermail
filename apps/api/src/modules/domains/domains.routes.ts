import { saveDomainSchema } from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import { isUuid, sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireAdmin } from "../auth/require-user.js";
import type { DomainsService } from "./domains.service.js";

export function registerDomainsRoutes(app: FastifyInstance, domains: DomainsService, auth: Auth) {
  const adminsOnly = { preHandler: requireAdmin(auth) };

  app.get("/api/domains", adminsOnly, () => domains.list());

  app.post("/api/domains", adminsOnly, async (request, reply) => {
    const body = saveDomainSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    if (!(await domains.add(body.data))) {
      return reply.code(409).send({ message: "This domain is already there" });
    }
    return reply.code(201).send();
  });

  app.put<IdParams>("/api/domains/:id", adminsOnly, async (request, reply) => {
    const body = saveDomainSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const { id } = request.params;
    if (!isUuid(id) || !(await domains.update(id, body.data))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });

  app.delete<IdParams>("/api/domains/:id", adminsOnly, async (request, reply) => {
    if (!isUuid(request.params.id)) {
      return sendNotFound(reply);
    }
    const result = await domains.remove(request.params.id);
    if (result === "not-found") {
      return sendNotFound(reply);
    }
    if (result === "has-mailboxes") {
      return reply.code(409).send({ message: "Remove its mailboxes first" });
    }
    return reply.code(204).send();
  });
}
