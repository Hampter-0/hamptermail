import type { FastifyReply } from "fastify";
import { z } from "zod";

export interface IdParams {
  Params: { id: string };
}

export function sendInvalidBody(reply: FastifyReply, error: z.ZodError) {
  return reply.code(400).send({ message: z.prettifyError(error) });
}

export function sendNotFound(reply: FastifyReply) {
  return reply.code(404).send({ message: "Not found" });
}

export function sendForbidden(reply: FastifyReply) {
  return reply.code(403).send({ message: "You don't have the right to do this" });
}

// Postgres throws on an id that isn't a UUID, so to us it simply doesn't exist.
export function isUuid(id: string) {
  return z.uuid().safeParse(id).success;
}
