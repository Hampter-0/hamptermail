import { describe, expect, it } from "vitest";
import { readVcards } from "./read-vcards.js";
import { writeVcards } from "./write-vcards.js";

function read(...lines: string[]) {
  return readVcards(new TextEncoder().encode(lines.join("\r\n")).buffer);
}

function card(...lines: string[]) {
  return ["BEGIN:VCARD", ...lines, "END:VCARD"];
}

describe("reading vCards", () => {
  it("takes names and addresses, whatever is around them", () => {
    const file = read(
      ...card(
        "VERSION:3.0",
        "N:Vos;Ada;;;",
        "FN:Ada Vos\\, PhD",
        'item1.EMAIL;TYPE=INTERNET;TYPE="a:b":Ada@Example.org',
        "EMAIL;PREF=1:mailto:ada@work.example",
        "TEL;TYPE=CELL:0612345678",
        "NOTE:FN:Not a name\\nEMAIL:not@this.one",
      ),
      ...card("VERSION:4.0", "FN:No Mail", "TEL:1"),
      ...card("FN:Same", "EMAIL:ADA@example.org"),
    );
    expect(file).toEqual({
      contacts: [
        { name: "Ada Vos, PhD", address: "ada@example.org" },
        { name: "Ada Vos, PhD", address: "ada@work.example" },
      ],
      skipped: 1,
    });
  });

  it("finds another name when there's no full one", () => {
    const { contacts } = read(
      ...card("FN:", "N:de Vries;Jan;Peter;Dr.;", "EMAIL:jan@example.org"),
      ...card("N:;;;;", "ORG:Acme\\; Co;Sales", "EMAIL:acme@example.org"),
      ...card("EMAIL:nobody@example.org"),
      ...card("FN:Broken", "EMAIL:not an address"),
    );
    expect(contacts.map(({ name }) => name)).toEqual([
      "Dr. Jan Peter de Vries",
      "Acme; Co",
      "nobody@example.org",
    ]);
  });

  it("glues long lines together, even when they're cut through a letter", () => {
    const bytes = new TextEncoder().encode("BEGIN:VCARD\nFN:Zoë Long\nEMAIL:zoe@example.org\n");
    const cut = bytes.indexOf(0xc3) + 1;
    const folded = new Uint8Array([...bytes.slice(0, cut), 13, 10, 32, ...bytes.slice(cut)]);
    expect(readVcards(folded.buffer).contacts[0]?.name).toBe("Zoë Long");
  });

  it("reads the files of old programs", () => {
    const { contacts } = read(
      ...card(
        "VERSION:2.1",
        "FN;CHARSET=ISO-8859-1;ENCODING=QUOTED-PRINTABLE:Ren=E9 =",
        "van Dam",
        "EMAIL;INTERNET:rene@example.org",
      ),
      ...card("FN;QUOTED-PRINTABLE:Zo=C3=AB", "EMAIL:zoe@example.org"),
    );
    expect(contacts.map(({ name }) => name)).toEqual(["René van Dam", "Zoë"]);

    const windows = Uint8Array.from("BEGIN:VCARD\nFN:Ren\xe9\nEMAIL:r@example.org", (char) =>
      char.charCodeAt(0),
    );
    expect(readVcards(windows.buffer).contacts[0]?.name).toBe("René");
  });

  it("isn't bothered by something else", () => {
    expect(read("name,email", "Ada,ada@example.org")).toEqual({ contacts: [], skipped: 0 });
  });
});

describe("writing vCards", () => {
  it("can be read again", () => {
    const contacts = [
      { name: "Vos, Ada; \\ Zoë", address: "ada@example.org" },
      { name: "BEGIN:VCARD", address: "o'neil+a@example.org" },
    ];
    const text = writeVcards(contacts);
    expect(readVcards(new TextEncoder().encode(text).buffer)).toEqual({ contacts, skipped: 0 });
  });
});
