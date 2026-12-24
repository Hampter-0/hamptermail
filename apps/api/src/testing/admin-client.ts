import type { FastifyInstance, HTTPMethods } from "fastify";
import { cookieHeader } from "./users-fixture.js";

export async function createClient(app: FastifyInstance, email: string, password: string) {
  const signedIn = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    payload: { email, password },
  });
  const cookie = cookieHeader(signedIn.headers["set-cookie"]);

  function send(
    method: HTTPMethods,
    url: string,
    payload?: object,
    headers: Record<string, string> = {},
  ) {
    return app.inject({ method, url, payload, headers: { ...headers, cookie } });
  }

  return {
    get: async <T>(url: string) => (await send("GET", url)).json<T>(),
    send,
  };
}

export type Client = Awaited<ReturnType<typeof createClient>>;
