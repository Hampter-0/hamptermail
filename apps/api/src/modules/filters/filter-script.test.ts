import type { Filter, FilterCondition } from "@hamptermail/shared";
import { describe, expect, it } from "vitest";
import { filterRule } from "./filter-rule.js";
import { noSettings, readSettings, writeScript } from "./filter-script.js";

const invoices: Filter = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Invoices",
  enabled: true,
  match: "all",
  conditions: [{ field: "subject", operator: "contains", value: "invoice" }],
  actions: [{ type: "move", folder: "Clients.Zoë" }, { type: "markRead" }],
  stop: true,
};
const autoReply = {
  ...noSettings.autoReply,
  enabled: true,
  message: 'Back on "Monday"\nJane',
  startsAt: "2026-12-24T23:00:00.000Z",
};

function testOf(condition: FilterCondition) {
  const rule = filterRule({ ...invoices, conditions: [condition] });
  return /allof \((.*)\) \{/.exec(rule)?.[1];
}

describe("filter script", () => {
  it("writes a filter, with flags before moving", () => {
    expect(filterRule(invoices)).toBe(
      [
        "# Invoices",
        'if allof (header :contains ["subject"] "invoice") {',
        '  addflag "\\\\Seen";',
        '  fileinto "Clients.Zoë";',
        "  stop;",
        "}",
      ].join("\n"),
    );
  });

  it("can't be broken out of", () => {
    const value = '"; discard; "\\';
    expect(testOf({ field: "from", operator: "contains", value })).toBe(
      String.raw`header :contains ["from"] "\"; discard; \"\\"`,
    );
    expect(testOf({ field: "from", operator: "starts", value: "a*b?" })).toBe(
      String.raw`address :all :matches ["from"] "a\\*b\\?*"`,
    );
  });

  it("leaves out what's off, but remembers it", () => {
    const settings = { ...noSettings, filters: [{ ...invoices, enabled: false }] };
    const script = writeScript(settings);
    expect(script).not.toContain("fileinto");
    expect(readSettings(script)).toEqual(settings);
  });

  it("answers before the filters and runs the other script last", () => {
    const otherScript = { name: "roundcube", enabled: true };
    const settings = { filters: [invoices], autoReply, otherScript };
    const script = writeScript(settings);
    const order = ["vacation :days", "fileinto ", "include :personal"];
    const places = order.map((text) => script.lastIndexOf(text));
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(places[0]).toBeGreaterThan(0);
    expect(script).toContain('"iso8601" "2026-12-24T23:00:00"');
    expect(readSettings(script)).toEqual(settings);
  });

  it("doesn't recognise a script that another app wrote", () => {
    expect(readSettings("# rule:[Invoices]\r\nkeep;\r\n")).toBeUndefined();
    expect(readSettings("# hamptermail: {broken\r\n")).toBeUndefined();
  });

  it("notices when another app changed the rules but kept our settings", () => {
    const script = writeScript({ ...noSettings, filters: [invoices] });
    expect(readSettings(script)).toBeDefined();
    expect(readSettings(script.replace('Clients.Zoë";', 'Trash";'))).toBeUndefined();
    expect(readSettings(`${script}discard;\r\n`)).toBeUndefined();
  });
});
