import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateRsvpInput } from "./validate-rsvp.ts";

describe("validateRsvpInput", () => {
  it("stores one attendee and drops a guest when the answer is no", () => {
    const result = validateRsvpInput({
      primaryName: "Manel Guest",
      primaryInstagram: "@Manel.Host",
      hasPlusOne: false,
      guestInstagram: "@someone",
    });
    assert.deepEqual(result, {
      ok: true,
      value: {
        primaryName: "Manel Guest",
        primaryInstagram: "manel.host",
        hasPlusOne: false,
        guestName: null,
        guestInstagram: null,
      },
    });
  });

  it("counts two seats without guest details when bringing someone", () => {
    const withoutGuest = validateRsvpInput({
      primaryName: "Ahmed",
      primaryInstagram: "@ahmed",
      hasPlusOne: true,
      guestName: null,
      guestInstagram: null,
    });
    assert.deepEqual(withoutGuest, {
      ok: true,
      value: {
        primaryName: "Ahmed",
        primaryInstagram: "ahmed",
        hasPlusOne: true,
        guestName: null,
        guestInstagram: null,
      },
    });

    const same = validateRsvpInput({
      primaryName: "Ahmed",
      primaryInstagram: "@Ahmed",
      hasPlusOne: true,
      guestName: "Also Ahmed",
      guestInstagram: "ahmed",
    });
    assert.equal(same.ok, false);
    if (!same.ok) assert.equal(same.error, "guest_same_as_primary");
  });

  it("accepts two distinct accounts", () => {
    const result = validateRsvpInput({
      primaryName: "Ahmed Ali",
      primaryInstagram: "https://www.instagram.com/ahmed123/",
      hasPlusOne: true,
      guestName: "Mohamed Hassan",
      guestInstagram: "https://instagram.com/mohamed456",
    });
    assert.deepEqual(result, {
      ok: true,
      value: {
        primaryName: "Ahmed Ali",
        primaryInstagram: "ahmed123",
        hasPlusOne: true,
        guestName: "Mohamed Hassan",
        guestInstagram: "mohamed456",
      },
    });
  });

  it("rejects a missing choice", () => {
    const result = validateRsvpInput({ primaryName: "Ahmed", primaryInstagram: "@ahmed" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "invalid_body");
  });
});
