import { describe, expect, it } from "vitest";
import { completeAddress, formatAddresses, parseAddresses, typedAt } from "./addresses.js";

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

  it("completes the one you're typing, also in the middle", () => {
    const ada = { name: "Vos, Ada", address: "ada@example.org" };
    const text = '"Bos, Bo" <bo@x.nl>, ad, eve@x.nl';
    const cursor = text.indexOf("ad,") + 2;
    expect(typedAt(text, cursor).text).toBe("ad");
    const { value, cursor: next } = completeAddress(text, cursor, ada);
    expect(value).toBe('"Bos, Bo" <bo@x.nl>, "Vos, Ada" <ada@example.org>, eve@x.nl');
    expect(value.slice(next)).toBe("eve@x.nl");
    expect(completeAddress("ad", 2, ada).value).toBe('"Vos, Ada" <ada@example.org>, ');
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
