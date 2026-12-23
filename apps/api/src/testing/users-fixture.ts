import type { FastifyInstance } from "fastify";
import type { Services } from "../services.js";

export const jane = {
  name: "Jane Doe",
  email: "jane@example.com",
  password: "correct-horse-battery",
};

interface TestServer {
  app: FastifyInstance;
  services: Services;
}

// Creates Jane the way a real install does: through the setup wizard.
export async function createAdmin({ app, services }: TestServer) {
  const response = await app.inject({
    method: "POST",
    url: "/api/setup",
    payload: { code: services.setup.code, ...jane },
  });
  if (response.statusCode !== 201) {
    throw new Error(`Setup failed: ${response.body}`);
  }
}

export function cookieHeader(setCookie: string | string[] | undefined) {
  return [setCookie ?? []]
    .flat()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

// Keeps what isn't replaced, like a browser does.
export function mergeCookies(current: string, setCookie: string | string[] | undefined) {
  const jar = new Map<string, string>();
  for (const pair of `${current}; ${cookieHeader(setCookie)}`.split("; ")) {
    const [name = "", ...value] = pair.split("=");
    if (name) {
      jar.set(name, value.join("="));
    }
  }
  return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
}

export function signIn(app: FastifyInstance, password = jane.password, cookie = "") {
  return app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    payload: { email: jane.email, password },
    headers: { cookie },
  });
}

export async function sessionEmail(app: FastifyInstance, cookie: string) {
  const response = await app.inject({
    method: "GET",
    url: "/api/auth/get-session",
    headers: { cookie },
  });
  return response.json<{ user: { email: string } } | null>()?.user.email;
}
