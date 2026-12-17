import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateRsvpInput } from "./validate-rsvp.ts";

describe("validateRsvpInput", () => {
  it("stores one attendee and drops a guest when the answer is no", () => {
    const result = validateRsvpInput({
      primaryInstagram: "@Manel.Host",
      hasPlusOne: false,
      guestInstagram: "@someone",
    });
    assert.deepEqual(result, {
      ok: true,
      value: { primaryInstagram: "manel.host", hasPlusOne: false, guestInstagram: null },
    });
  });

  it("requires a different guest username when bringing someone", () => {
    const missing = validateRsvpInput({
      primaryInstagram: "@ahmed",
      hasPlusOne: true,
      guestInstagram: "",
    });
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.equal(missing.error, "guest_required");

    const same = validateRsvpInput({
      primaryInstagram: "@Ahmed",
      hasPlusOne: true,
      guestInstagram: "ahmed",
    });
    assert.equal(same.ok, false);
    if (!same.ok) assert.equal(same.error, "guest_same_as_primary");
  });

  it("accepts two distinct accounts", () => {
    const result = validateRsvpInput({
      primaryInstagram: "@ahmed123",
      hasPlusOne: true,
      guestInstagram: "@mohamed456",
    });
    assert.deepEqual(result, {
      ok: true,
      value: { primaryInstagram: "ahmed123", hasPlusOne: true, guestInstagram: "mohamed456" },
    });
  });

  it("rejects a missing choice", () => {
    const result = validateRsvpInput({ primaryInstagram: "@ahmed" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "invalid_body");
  });
});
