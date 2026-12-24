import { folderQuerySchema, saveFolderSchema } from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import { sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import { readerOf } from "../mail/reader-of.js";
import type { FoldersService } from "./folders.service.js";

// Forgetting to say which folder shouldn't end up at the inbox here.
const pathSchema = folderQuerySchema.extend({ folder: folderQuerySchema.shape.folder.unwrap() });

export function registerFoldersRoutes(scope: FastifyInstance, folders: FoldersService) {
  scope.post<IdParams>("/folders", async (request, reply) => {
    const body = saveFolderSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const created = await folders.create(readerOf(request), body.data);
    if (!created) {
      return sendNotFound(reply);
    }
    return reply.code(201).send(created);
  });

  scope.put<IdParams>("/folders", async (request, reply) => {
    const query = pathSchema.safeParse(request.query);
    if (!query.success) {
      return sendInvalidBody(reply, query.error);
    }
    const body = saveFolderSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const saved = await folders.change(readerOf(request), query.data.folder, body.data);
    return saved ?? sendNotFound(reply);
  });

  scope.delete<IdParams>("/folders", async (request, reply) => {
    const query = pathSchema.safeParse(request.query);
    if (!query.success) {
      return sendInvalidBody(reply, query.error);
    }
    if (!(await folders.remove(readerOf(request), query.data.folder))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });

  scope.post<IdParams>("/folders/empty", async (request, reply) => {
    const query = pathSchema.safeParse(request.query);
    if (!query.success) {
      return sendInvalidBody(reply, query.error);
    }
    if (!(await folders.empty(readerOf(request), query.data.folder))) {
      return sendNotFound(reply);
    }
    return reply.code(204).send();
  });
}
