import { inviteUserSchema, updateUserSchema } from "@hamptermail/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { isUuid, sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireAdmin, signedInUser } from "../auth/require-user.js";
import type { ChangeUserResult, UsersService } from "./users.service.js";

function sendResult(reply: FastifyReply, result: ChangeUserResult) {
  if (result === "not-found") {
    return sendNotFound(reply);
  }
  if (result === "yourself") {
    return reply.code(409).send({ message: "Ask another admin to do this for you" });
  }
  return reply.code(204).send();
}

export function registerUsersRoutes(app: FastifyInstance, users: UsersService, auth: Auth) {
  const adminsOnly = { preHandler: requireAdmin(auth) };

  app.get("/api/users", adminsOnly, () => users.list());

  app.post("/api/users", adminsOnly, async (request, reply) => {
    const body = inviteUserSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const result = await users.invite(body.data, signedInUser(request));
    if (result === "email-taken") {
      return reply.code(409).send({ message: "There is already a user with this email" });
    }
    return reply.code(201).send(result);
  });

  app.post<IdParams>("/api/users/:id/invite", adminsOnly, async (request, reply) => {
    if (!isUuid(request.params.id)) {
      return sendNotFound(reply);
    }
    const invite = await users.inviteAgain(request.params.id, signedInUser(request));
    return invite ?? sendNotFound(reply);
  });

  app.put<IdParams>("/api/users/:id", adminsOnly, async (request, reply) => {
    const body = updateUserSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    if (!isUuid(request.params.id)) {
      return sendNotFound(reply);
    }
    return sendResult(
      reply,
      await users.update(request.params.id, body.data, signedInUser(request)),
    );
  });

  app.delete<IdParams>("/api/users/:id", adminsOnly, async (request, reply) => {
    if (!isUuid(request.params.id)) {
      return sendNotFound(reply);
    }
    return sendResult(reply, await users.remove(request.params.id, signedInUser(request)));
  });
}
