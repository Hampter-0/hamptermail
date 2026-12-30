import type { FastifyInstance } from "fastify";
import type { Auth } from "../auth/auth.js";
import { requireAdmin } from "../auth/require-user.js";
import type { UpdatesService } from "./updates.service.js";

export function registerUpdatesRoutes(app: FastifyInstance, updates: UpdatesService, auth: Auth) {
  const adminsOnly = { preHandler: requireAdmin(auth) };

  app.get("/api/updates", adminsOnly, () => updates.status());

  app.post("/api/updates/check", adminsOnly, async (_request, reply) => {
    if (!(await updates.check())) {
      return reply.code(503).send({ message: "Could not reach GitHub. Try again later." });
    }
    return updates.status();
  });
}
