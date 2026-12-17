import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toCsv } from "./csv.ts";

describe("toCsv", () => {
  it("adds a BOM, quotes commas, and neutralizes formulas", () => {
    const csv = toCsv(["Name", "Note"], [["@ahmed", 'hello, "there"'], ["=cmd", "ok"]]);
    assert.ok(csv.startsWith("\uFEFF"));
    assert.ok(csv.includes('"hello, ""there"""'));
    assert.ok(csv.includes("'=cmd"));
  });
});
