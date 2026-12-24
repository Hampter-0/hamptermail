import type { Readable } from "node:stream";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { sendInvalidBody, sendNotFound, type IdParams } from "../../lib/http.js";
import { readerOf } from "../mail/reader-of.js";
import type { ComposeService } from "./compose.service.js";

function decode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return "attachment";
  }
}

// In headers and not in the address, because addresses end up in the logs.
const headersSchema = z.object({
  "x-file-name": z.string().min(1).max(2000).transform(decode),
  "x-file-type": z
    .string()
    .regex(/^[\w.+-]+\/[\w.+-]+$/)
    .catch("application/octet-stream"),
});

export function registerUploadRoute(scope: FastifyInstance, compose: ComposeService) {
  void scope.register((uploads, _options, done) => {
    // Straight to disk instead of into memory first.
    uploads.addContentTypeParser("application/octet-stream", (_request, body, parsed) => {
      parsed(null, body);
    });

    uploads.post<IdParams>("/uploads", async (request, reply) => {
      const headers = headersSchema.safeParse(request.headers);
      if (!headers.success) {
        return sendInvalidBody(reply, headers.error);
      }
      const file = { name: headers.data["x-file-name"], type: headers.data["x-file-type"] };
      const upload = await compose.addUpload(readerOf(request), file, request.body as Readable);
      return upload ?? sendNotFound(reply);
    });

    done();
  });
}
