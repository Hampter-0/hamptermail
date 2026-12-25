import { pushDeviceSchema } from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import { sendInvalidBody } from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireUser, signedInUser } from "../auth/require-user.js";
import type { PushService } from "./push.service.js";

export function registerPushRoutes(app: FastifyInstance, push: PushService, auth: Auth) {
  const signedIn = { preHandler: requireUser(auth) };

  app.addHook("preClose", (done) => {
    push.stop();
    done();
  });

  app.get("/api/push", signedIn, () => ({ app: push.app() }));

  app.put("/api/push/device", signedIn, async (request, reply) => {
    const body = pushDeviceSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    await push.addDevice(signedInUser(request).id, body.data);
    return reply.code(204).send();
  });
}
