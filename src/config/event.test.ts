import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatEventDate } from "./event.ts";

describe("formatEventDate", () => {
  it("formats the engagement date without shifting the weekday", () => {
    const date = formatEventDate("2027-02-04");
    assert.equal(date.weekday, "Thursday");
    assert.equal(date.short, "February 4, 2027");
    assert.equal(date.full, "Thursday, February 4, 2027");
  });
});
