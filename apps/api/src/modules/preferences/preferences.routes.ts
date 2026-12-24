import { changePreferencesSchema } from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import { sendInvalidBody } from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireUser, signedInUser } from "../auth/require-user.js";
import type { PreferencesService } from "./preferences.service.js";

export function registerPreferencesRoutes(
  app: FastifyInstance,
  preferences: PreferencesService,
  auth: Auth,
) {
  const signedIn = { preHandler: requireUser(auth) };

  app.get("/api/preferences", signedIn, (request) => preferences.find(signedInUser(request).id));

  app.patch("/api/preferences", signedIn, async (request, reply) => {
    const body = changePreferencesSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    await preferences.change(signedInUser(request).id, body.data);
    return reply.code(204).send();
  });
}
