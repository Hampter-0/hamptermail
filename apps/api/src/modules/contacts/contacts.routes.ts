import {
  addContactSchema,
  importContactsSchema,
  suggestionQuerySchema,
  updateContactSchema,
} from "@hamptermail/shared";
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
import type { ContactResult, ContactsService } from "./contacts.service.js";

// Enough for the most contacts you can import at once.
const IMPORT_LIMIT = { bodyLimit: 5_000_000 };

type AddressParams = IdParams & { Params: { address: string } };

function sendResult(reply: FastifyReply, result: ContactResult) {
  if (result === "not-found") {
    return sendNotFound(reply);
  }
  if (result === "forbidden") {
    return sendForbidden(reply);
  }
  if (result === "taken") {
    return reply.code(409).send({ message: "This address is already there" });
  }
  return reply.code(204).send();
}

export function registerContactsRoutes(
  app: FastifyInstance,
  contacts: ContactsService,
  auth: Auth,
) {
  const signedIn = { preHandler: requireUser(auth) };

  app.get("/api/contacts", signedIn, (request) => contacts.list(signedInUser(request).id));

  app.post("/api/contacts", signedIn, async (request, reply) => {
    const body = addContactSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    return sendResult(reply, await contacts.add(signedInUser(request).id, body.data));
  });

  app.post("/api/contacts/import", { ...signedIn, ...IMPORT_LIMIT }, async (request, reply) => {
    const body = importContactsSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const result = await contacts.importAll(signedInUser(request).id, body.data);
    if (typeof result === "string") {
      return sendResult(reply, result);
    }
    return result;
  });

  app.put<IdParams>("/api/contacts/:id", signedIn, async (request, reply) => {
    const body = updateContactSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const { id } = request.params;
    if (!isUuid(id)) {
      return sendNotFound(reply);
    }
    return sendResult(reply, await contacts.update(signedInUser(request).id, id, body.data));
  });

  app.delete<IdParams>("/api/contacts/:id", signedIn, async (request, reply) => {
    const { id } = request.params;
    if (!isUuid(id)) {
      return sendNotFound(reply);
    }
    return sendResult(reply, await contacts.remove(signedInUser(request).id, id));
  });

  app.get<IdParams>("/api/my-mailboxes/:id/suggestions", signedIn, async (request, reply) => {
    const query = suggestionQuerySchema.safeParse(request.query);
    if (!query.success) {
      return sendInvalidBody(reply, query.error);
    }
    const { id } = request.params;
    if (!isUuid(id)) {
      return sendNotFound(reply);
    }
    const found = await contacts.suggest(signedInUser(request).id, id, query.data.search);
    return found ?? sendNotFound(reply);
  });

  app.delete<AddressParams>(
    "/api/my-mailboxes/:id/suggestions/:address",
    signedIn,
    async (request, reply) => {
      const { id, address } = request.params;
      if (!isUuid(id)) {
        return sendNotFound(reply);
      }
      return sendResult(reply, await contacts.forget(signedInUser(request).id, id, address));
    },
  );
}
