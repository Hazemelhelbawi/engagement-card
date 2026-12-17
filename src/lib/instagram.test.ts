import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatHandle, normalizeInstagram, parseInstagramProfile } from "./instagram.ts";

describe("normalizeInstagram", () => {
  it("trims, removes @, and lowercases", () => {
    assert.equal(normalizeInstagram("  @Ahmed.User_1  "), "ahmed.user_1");
  });

  it("reads usernames from full profile links", () => {
    assert.equal(
      normalizeInstagram("https://www.instagram.com/Manel.Host/"),
      "manel.host",
    );
    assert.equal(normalizeInstagram("instagram.com/ahmed123"), "ahmed123");
    assert.equal(normalizeInstagram("https://m.instagram.com/guest_one"), "guest_one");
  });

  it("rejects blanks, spaces, and invalid shapes", () => {
    assert.equal(normalizeInstagram(""), null);
    assert.equal(normalizeInstagram("ahmed user"), null);
    assert.equal(normalizeInstagram("@.ahmed"), null);
    assert.equal(normalizeInstagram("ahmed."), null);
    assert.equal(normalizeInstagram("ahmed..user"), null);
    assert.equal(normalizeInstagram("javascript:alert"), null);
    assert.equal(normalizeInstagram(42), null);
    assert.equal(normalizeInstagram("https://www.instagram.com/p/ABC123/"), null);
    assert.equal(normalizeInstagram("https://tiktok.com/@ahmed"), null);
  });
});

describe("parseInstagramProfile", () => {
  it("returns a canonical profile URL", () => {
    assert.deepEqual(parseInstagramProfile("https://www.instagram.com/ahmed123/"), {
      username: "ahmed123",
      profileUrl: "https://www.instagram.com/ahmed123/",
    });
  });
});

describe("formatHandle", () => {
  it("adds @ and uses a dash when empty", () => {
    assert.equal(formatHandle("ahmed123"), "@ahmed123");
    assert.equal(formatHandle(null), "—");
  });
});