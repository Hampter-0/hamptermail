import { changeEmailSchema, MAX_PICTURE_BYTES, saveNameSchema } from "@hamptermail/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { isUuid, sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { toFetchHeaders } from "../auth/fetch-headers.js";
import { requireUser, signedInUser } from "../auth/require-user.js";
import type { AccountService } from "./account.service.js";

function passwordChecker(auth: Auth, request: FastifyRequest) {
  return async (password: string) => {
    const response = await auth.api.verifyPassword({
      body: { password },
      headers: toFetchHeaders(request.headers),
      asResponse: true,
    });
    return response.ok;
  };
}

export function registerAccountRoutes(app: FastifyInstance, account: AccountService, auth: Auth) {
  const signedIn = { preHandler: requireUser(auth) };

  app.get("/api/account", signedIn, (request) => account.get(signedInUser(request)));

  app.put("/api/account/name", signedIn, async (request, reply) => {
    const body = saveNameSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    await account.setName(signedInUser(request).id, body.data.name);
    return reply.code(204).send();
  });

  app.put("/api/account/email", signedIn, async (request, reply) => {
    const body = changeEmailSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const checkPassword = passwordChecker(auth, request);
    const result = await account.changeEmail(signedInUser(request), body.data, checkPassword);
    if (result !== "ok") {
      return reply.code(422).send({ message: "Could not change the address", code: result });
    }
    return reply.code(204).send();
  });

  app.delete("/api/account/picture", signedIn, async (request, reply) => {
    await account.removePicture(signedInUser(request).id);
    return reply.code(204).send();
  });

  app.get<IdParams>("/api/pictures/:id", signedIn, async (request, reply) => {
    const { id } = request.params;
    const picture = isUuid(id) && (await account.findPicture(id));
    if (!picture) {
      return sendNotFound(reply);
    }
    return reply
      .headers({
        "content-type": picture.type,
        "cache-control": "private, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      })
      .send(Buffer.from(picture.data, "base64"));
  });

  // In its own scope, so only this route takes pictures.
  void app.register((pictures, _options, done) => {
    pictures.addContentTypeParser(
      /^image\//,
      { parseAs: "buffer", bodyLimit: MAX_PICTURE_BYTES },
      (_request, body, parsed) => {
        parsed(null, body);
      },
    );
    pictures.put("/api/account/picture", signedIn, async (request, reply) => {
      const { body } = request;
      if (!Buffer.isBuffer(body) || !(await account.setPicture(signedInUser(request).id, body))) {
        return reply.code(422).send({ message: "Not a picture", code: "NOT_A_PICTURE" });
      }
      return reply.code(204).send();
    });
    done();
  });
}
