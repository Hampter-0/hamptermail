import { describe, expect, it } from "vitest";
import { formatAddresses, parseAddresses } from "./addresses.js";

describe("addresses", () => {
  it("reads names, commas in names and semicolons", () => {
    const { valid, invalid } = parseAddresses(
      'ada@example.org; Bob <bob@example.org>, "Vos, Ada" <vos@example.org>,',
    );
    expect(invalid).toEqual([]);
    expect(valid).toEqual([
      { name: "", address: "ada@example.org" },
      { name: "Bob", address: "bob@example.org" },
      { name: "Vos, Ada", address: "vos@example.org" },
    ]);
  });

  it("points out what isn't an address", () => {
    expect(parseAddresses("ada, bob@example.org").invalid).toEqual(["ada"]);
  });

  it("reads back what it wrote", () => {
    const people = [
      { name: "Vos, Ada", address: "vos@example.org" },
      { name: "Zoë", address: "zoe@example.org" },
      { name: "", address: "x@example.org" },
    ];
    expect(parseAddresses(formatAddresses(people)).valid).toEqual(people);
  });
});
