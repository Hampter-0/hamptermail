import { describe, expect, it } from "vitest";
import { parseEnv } from "./env.js";

const required = {
  DATABASE_URL: "postgres://hamptermail:hamptermail@localhost:5432/hamptermail",
};

describe("parseEnv", () => {
  it("applies defaults", () => {
    expect(parseEnv(required)).toEqual({
      NODE_ENV: "development",
      HOST: "0.0.0.0",
      PORT: 3000,
      LOG_LEVEL: "info",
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

  it("treats an empty web folder as unset", () => {
    expect(parseEnv({ ...required, WEB_DIST_DIR: "" }).WEB_DIST_DIR).toBeUndefined();
  });
});
