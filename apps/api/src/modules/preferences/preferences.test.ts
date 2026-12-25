import { userPreference } from "@hamptermail/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMailServer } from "../../testing/fake-mail-store.js";

let setup: Awaited<ReturnType<typeof createMailServer>>;

beforeEach(async () => {
  setup = await createMailServer({});
});

afterEach(async () => {
  await setup.server.app.close();
});

const defaults = {
  readingPane: "right",
  groupConversations: true,
  markRead: "now",
  afterMove: "list",
  shortcuts: true,
  undoSend: "10",
  imageSenders: [],
};

describe("preferences", () => {
  it("remembers what you change and leaves the rest alone", async () => {
    const { admin } = setup;
    expect(await admin.get("/api/preferences")).toEqual(defaults);

    const first = await admin.send("PATCH", "/api/preferences", { markRead: "never" });
    expect(first.statusCode).toBe(204);
    await admin.send("PATCH", "/api/preferences", { shortcuts: false });
    expect(await admin.get("/api/preferences")).toEqual({
      ...defaults,
      markRead: "never",
      shortcuts: false,
    });
  });

  it("keeps senders in lower case", async () => {
    const { admin } = setup;
    await admin.send("PATCH", "/api/preferences", { imageSenders: ["News@Shop.example"] });
    expect(await admin.get("/api/preferences")).toEqual({
      ...defaults,
      imageSenders: ["news@shop.example"],
    });
  });

  it("refuses values that don't exist", async () => {
    const { admin } = setup;
    const response = await admin.send("PATCH", "/api/preferences", { markRead: "tomorrow" });
    expect(response.statusCode).toBe(400);
  });

  it("falls back to the default when a saved value isn't an option anymore", async () => {
    const { admin, server } = setup;
    await admin.send("PATCH", "/api/preferences", { afterMove: "next" });
    await server.db.update(userPreference).set({ values: { afterMove: "next", markRead: "old" } });
    expect(await admin.get("/api/preferences")).toEqual({ ...defaults, afterMove: "next" });
  });

  it("needs you to be signed in", async () => {
    const { app } = setup.server;
    const response = await app.inject({ method: "GET", url: "/api/preferences" });
    expect(response.statusCode).toBe(401);
  });
});
