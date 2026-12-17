import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createRateLimiter } from "./rate-limit.ts";

describe("rateLimit", () => {
  it("blocks after the limit until the window passes", () => {
    const limit = createRateLimiter();
    assert.equal(limit("guest", 2, 1_000, 0).ok, true);
    assert.equal(limit("guest", 2, 1_000, 10).ok, true);
    const blocked = limit("guest", 2, 1_000, 20);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.equal(blocked.retryAfterSeconds, 1);
    assert.equal(limit("guest", 2, 1_000, 1_000).ok, true);
  });
});
