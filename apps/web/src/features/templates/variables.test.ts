import { describe, expect, it } from "vitest";
import { fillVariables } from "./variables.js";

const writer = {
  user: { name: "Jane <3", email: "jane@example.com" },
  mailbox: { displayName: "Support", address: "support@example.com" },
};

describe("fillVariables", () => {
  it("fills in what it knows, safely", () => {
    const html = "<p>{{user.name}}, {{ mailbox.name }} {{user.nam}} {{constructor}}</p>";
    expect(fillVariables(html, writer)).toBe(
      "<p>Jane &lt;3, Support {{user.nam}} {{constructor}}</p>",
    );
  });
});
