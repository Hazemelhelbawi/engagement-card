import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatHandle, normalizeInstagram } from "./instagram.ts";

describe("normalizeInstagram", () => {
  it("trims, removes @, and lowercases", () => {
    assert.equal(normalizeInstagram("  @Ahmed.User_1  "), "ahmed.user_1");
  });

  it("rejects blanks, spaces, and invalid shapes", () => {
    assert.equal(normalizeInstagram(""), null);
    assert.equal(normalizeInstagram("ahmed user"), null);
    assert.equal(normalizeInstagram("@.ahmed"), null);
    assert.equal(normalizeInstagram("ahmed."), null);
    assert.equal(normalizeInstagram("ahmed..user"), null);
    assert.equal(normalizeInstagram("javascript:alert"), null);
    assert.equal(normalizeInstagram(42), null);
  });
});

describe("formatHandle", () => {
  it("adds @ and uses a dash when empty", () => {
    assert.equal(formatHandle("ahmed123"), "@ahmed123");
    assert.equal(formatHandle(null), "—");
  });
});
