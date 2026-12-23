import { describe, expect, it } from "vitest";
import { createSecretBox } from "./secret-box.js";

const box = createSecretBox("a-secret-of-at-least-32-characters", "test");

describe("secret box", () => {
  it("gives back what was encrypted", () => {
    expect(box.decrypt(box.encrypt("pässword", "a@example.com"), "a@example.com")).toBe("pässword");
  });

  it("never encrypts to the same value twice", () => {
    expect(box.encrypt("password", "a")).not.toBe(box.encrypt("password", "a"));
  });

  it("refuses another owner's secret or another key", () => {
    const encrypted = box.encrypt("password", "a@example.com");
    const other = createSecretBox("another-secret-of-32-characters-x", "test");

    expect(() => box.decrypt(encrypted, "b@example.com")).toThrow();
    expect(() => other.decrypt(encrypted, "a@example.com")).toThrow();
  });
});
