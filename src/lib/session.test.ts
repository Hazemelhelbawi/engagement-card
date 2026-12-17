import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSessionToken, readSession } from "./session.ts";

const secret = "test-session-secret-with-32-chars-min";

describe("session", () => {
  it("accepts a token it just signed", async () => {
    const token = await createSessionToken(secret, 1_000);
    assert.equal(await readSession(token, secret, 1_000), true);
  });

  it("rejects tampering, expiry, and a short secret", async () => {
    const token = await createSessionToken(secret, 1_000);
    assert.equal(await readSession(`${token}x`, secret, 1_000), false);
    assert.equal(await readSession(token, secret, 1_000 + 1000 * 60 * 60 * 13), false);
    assert.equal(await readSession(token, "too-short", 1_000), false);
  });
});
