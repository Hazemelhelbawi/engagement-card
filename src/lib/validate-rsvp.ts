import { normalizeInstagram } from "./instagram";
import { normalizePersonName } from "./person-name";
import type { RsvpInput } from "../types/rsvp";

const IDEMPOTENCY_KEY =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ValidationResult =
  | { ok: true; value: RsvpInput }
  | {
      ok: false;
      error:
        | "invalid_body"
        | "invalid_name"
        | "invalid_instagram"
        | "guest_required"
        | "guest_same_as_primary";
    };

export function isIdempotencyKey(value: unknown): value is string {
  return typeof value === "string" && IDEMPOTENCY_KEY.test(value);
}

export function validateRsvpInput(input: unknown): ValidationResult {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "invalid_body" };
  }

  const body = input as Record<string, unknown>;
  const primaryName = normalizePersonName(body.primaryName);
  if (!primaryName) return { ok: false, error: "invalid_name" };

  const primary = normalizeInstagram(body.primaryInstagram);
  if (!primary) return { ok: false, error: "invalid_instagram" };
  if (typeof body.hasPlusOne !== "boolean") return { ok: false, error: "invalid_body" };

  if (!body.hasPlusOne) {
    return {
      ok: true,
      value: { primaryName, primaryInstagram: primary, hasPlusOne: false, guestName: null, guestInstagram: null },
    };
  }

  let guestName: string | null = null;
  if (typeof body.guestName === "string" && body.guestName.trim() !== "") {
    guestName = normalizePersonName(body.guestName);
    if (!guestName) return { ok: false, error: "invalid_name" };
  }

  let guest: string | null = null;
  if (typeof body.guestInstagram === "string" && body.guestInstagram.trim() !== "") {
    guest = normalizeInstagram(body.guestInstagram);
    if (!guest) return { ok: false, error: "invalid_instagram" };
    if (guest === primary) return { ok: false, error: "guest_same_as_primary" };
  }

  return {
    ok: true,
    value: {
      primaryName,
      primaryInstagram: primary,
      hasPlusOne: true,
      guestName,
      guestInstagram: guest,
    },
  };
}