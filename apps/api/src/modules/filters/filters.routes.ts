import { saveMailFiltersSchema } from "@hamptermail/shared";
import type { FastifyInstance } from "fastify";
import { sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import { readerOf } from "../mail/reader-of.js";
import type { FiltersService } from "./filters.service.js";

export function registerFiltersRoutes(scope: FastifyInstance, filters: FiltersService) {
  scope.get<IdParams>("/filters", async (request, reply) => {
    const current = await filters.read(readerOf(request));
    return current ?? sendNotFound(reply);
  });

  scope.put<IdParams>("/filters", async (request, reply) => {
    const body = saveMailFiltersSchema.safeParse(request.body);
    if (!body.success) {
      return sendInvalidBody(reply, body.error);
    }
    const saved = await filters.save(readerOf(request), body.data);
    return saved ?? sendNotFound(reply);
  });
}
