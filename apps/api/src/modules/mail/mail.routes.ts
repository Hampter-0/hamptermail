import {
  folderQuerySchema,
  listMessagesQuerySchema,
  searchMessagesQuerySchema,
} from "@hamptermail/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { isUuid, sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import type { Auth } from "../auth/auth.js";
import { requireUser } from "../auth/require-user.js";
import { registerComposeRoutes } from "../compose/compose.routes.js";
import type { ComposeService } from "../compose/compose.service.js";
import { SendError } from "../compose/send-error.js";
import { FilterError } from "../filters/filter-error.js";
import { registerFiltersRoutes } from "../filters/filters.routes.js";
import type { FiltersService } from "../filters/filters.service.js";
import { FolderError } from "../folders/folder-error.js";
import { registerFoldersRoutes } from "../folders/folders.routes.js";
import type { FoldersService } from "../folders/folders.service.js";
import { registerInvitationRoute } from "../invitations/invitations.routes.js";
import type { InvitationsService } from "../invitations/invitations.service.js";
import { registerScheduledRoutes } from "../scheduled/scheduled.routes.js";
import type { ScheduledService } from "../scheduled/scheduled.service.js";
import { registerUnsubscribeRoute } from "../unsubscribe/unsubscribe.routes.js";
import type { UnsubscribeService } from "../unsubscribe/unsubscribe.service.js";
import { attachmentHeaders } from "./attachment-headers.js";
import { registerMailActionRoutes } from "./mail-actions.routes.js";
import type { MailService } from "./mail.service.js";
import { MailboxUnavailableError } from "./mailbox-unavailable-error.js";
import { NoPermissionError } from "./no-permission-error.js";
import { readerOf } from "./reader-of.js";

const messageSchema = folderQuerySchema.extend({ uid: z.coerce.number().int().positive() });
const attachmentSchema = messageSchema.extend({ part: z.string().regex(/^\d+(\.\d+)*$/) });

function locationOf(request: FastifyRequest<IdParams>) {
  return { ...(request.query as object), ...request.params };
}

interface MailServices {
  mail: MailService;
  compose: ComposeService;
  filters: FiltersService;
  folders: FoldersService;
  invitations: InvitationsService;
  scheduled: ScheduledService;
  unsubscribe: UnsubscribeService;
}

export function registerMailRoutes(
  app: FastifyInstance,
  { mail, compose, filters, folders, invitations, scheduled, unsubscribe }: MailServices,
  auth: Auth,
) {
  app.addHook("onClose", () => {
    mail.close();
  });

  // In a scope of its own, so the hooks and error handler only apply to these routes.
  void app.register(
    (scope, _options, done) => {
      scope.addHook("preHandler", requireUser(auth));
      scope.addHook<IdParams>("preHandler", async (request, reply) => {
        if (!isUuid(request.params.id)) {
          return sendNotFound(reply);
        }
      });
      scope.setErrorHandler((error, _request, reply) => {
        if (error instanceof MailboxUnavailableError) {
          // Not a 502: Cloudflare would replace our explanation with its own page.
          return reply.code(422).send({ message: error.message, code: error.reason });
        }
        if (error instanceof NoPermissionError) {
          return reply.code(403).send({ message: error.message });
        }
        if (error instanceof FilterError || error instanceof FolderError) {
          return reply.code(error.status).send({ message: error.message, code: error.reason });
        }
        if (error instanceof SendError) {
          // Not a 502: Cloudflare would replace our explanation with its own page.
          return reply.code(422).send({ message: error.message, code: error.reason });
        }
        return reply.send(error);
      });

      scope.get<IdParams>("/folders", async (request, reply) => {
        const list = await mail.listFolders(readerOf(request));
        return list ?? sendNotFound(reply);
      });

      scope.get<IdParams>("/messages", async (request, reply) => {
        const query = listMessagesQuerySchema.safeParse(request.query);
        if (!query.success) {
          return sendInvalidBody(reply, query.error);
        }
        const page = await mail.listMessages(readerOf(request), query.data);
        return page ?? sendNotFound(reply);
      });

      scope.get<IdParams>("/search", async (request, reply) => {
        const query = searchMessagesQuerySchema.safeParse(request.query);
        if (!query.success) {
          return sendInvalidBody(reply, query.error);
        }
        const page = await mail.searchMessages(readerOf(request), query.data);
        return page ?? sendNotFound(reply);
      });

      scope.get<IdParams>("/messages/:uid", async (request, reply) => {
        const location = messageSchema.safeParse(locationOf(request));
        if (!location.success) {
          return sendInvalidBody(reply, location.error);
        }
        const { folder, uid } = location.data;
        const message = await mail.readMessage(readerOf(request), folder, uid);
        return message ?? sendNotFound(reply);
      });

      scope.get<IdParams>("/messages/:uid/conversation", async (request, reply) => {
        const location = messageSchema.safeParse(locationOf(request));
        if (!location.success) {
          return sendInvalidBody(reply, location.error);
        }
        const { folder, uid } = location.data;
        const others = await mail.readConversation(readerOf(request), folder, uid);
        return others ?? sendNotFound(reply);
      });

      registerMailActionRoutes(scope, mail);
      registerComposeRoutes(scope, compose);
      registerFiltersRoutes(scope, filters);
      registerFoldersRoutes(scope, folders);
      registerScheduledRoutes(scope, scheduled);
      registerInvitationRoute(scope, invitations);
      registerUnsubscribeRoute(scope, unsubscribe);

      scope.get<IdParams>("/messages/:uid/attachments/:part", async (request, reply) => {
        const location = attachmentSchema.safeParse(locationOf(request));
        if (!location.success) {
          return sendInvalidBody(reply, location.error);
        }
        const file = await mail.readAttachment(readerOf(request), location.data);
        if (!file) {
          return sendNotFound(reply);
        }
        return reply.headers(attachmentHeaders(file)).send(file.content);
      });

      done();
    },
    { prefix: "/api/my-mailboxes/:id" },
  );
}
