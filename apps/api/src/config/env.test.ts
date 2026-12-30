import { describe, expect, it } from "vitest";
import { parseEnv } from "./env.js";

const required = {
  DATABASE_URL: "postgres://hamptermail:hamptermail@localhost:5432/hamptermail",
  AUTH_SECRET: "test-secret-that-is-at-least-32-characters-long",
};

describe("parseEnv", () => {
  it("applies defaults", () => {
    expect(parseEnv(required)).toEqual({
      NODE_ENV: "development",
      HOST: "0.0.0.0",
      PORT: 3000,
      LOG_LEVEL: "info",
      APP_URL: "http://localhost:3000",
      TRUST_PROXY: false,
      UPDATE_CHECK: true,
      SMTP_PORT: 587,
      ...required,
    });
  });

  it("reads the port as a number", () => {
    expect(parseEnv({ ...required, PORT: "8080" }).PORT).toBe(8080);
  });

  it("rejects an invalid port", () => {
    expect(() => parseEnv({ ...required, PORT: "not-a-port" })).toThrow(/PORT/);
  });

  it("requires a postgres database url", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
    expect(() => parseEnv({ DATABASE_URL: "mysql://localhost/hamptermail" })).toThrow(
      /DATABASE_URL/,
    );
  });

  it("requires a long auth secret", () => {
    expect(() => parseEnv({ ...required, AUTH_SECRET: "short" })).toThrow(/AUTH_SECRET/);
  });

  it("reads flags and leaves empty ones unset", () => {
    const env = parseEnv({ ...required, TRUST_PROXY: "true", SMTP_SECURE: "" });

    expect(env.TRUST_PROXY).toBe(true);
    expect(env.SMTP_SECURE).toBeUndefined();
    expect(() => parseEnv({ ...required, TRUST_PROXY: "yes" })).toThrow(/TRUST_PROXY/);
  });

  it("treats an empty web folder as unset", () => {
    expect(parseEnv({ ...required, WEB_DIST_DIR: "" }).WEB_DIST_DIR).toBeUndefined();
  });
});
