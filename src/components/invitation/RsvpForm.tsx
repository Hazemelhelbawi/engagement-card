"use client";

import { FormEvent, useEffect, useState } from "react";
import { eventConfig } from "@/config/event";
import { formatHandle } from "@/lib/instagram";
import { messageFor } from "@/lib/messages";
import type { RsvpRecord } from "@/types/rsvp";

const SUCCESS_KEY = "am-engagement-rsvp-v1";
const IDEMPOTENCY_KEY = "am-engagement-idempotency-v1";

function readStoredReply(): RsvpRecord | null {
  try {
    const raw = sessionStorage.getItem(SUCCESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RsvpRecord>;
    if (typeof parsed.primaryInstagram !== "string" || typeof parsed.totalAttendees !== "number") return null;
    return {
      id: typeof parsed.id === "string" ? parsed.id : "",
      primaryInstagram: parsed.primaryInstagram,
      guestInstagram: typeof parsed.guestInstagram === "string" ? parsed.guestInstagram : null,
      hasPlusOne: parsed.hasPlusOne === true,
      totalAttendees: parsed.totalAttendees,
      submittedAt: typeof parsed.submittedAt === "string" ? parsed.submittedAt : "",
    };
  } catch {
    return null;
  }
}

function ensureIdempotencyKey() {
  const existing = sessionStorage.getItem(IDEMPOTENCY_KEY);
  if (existing) return existing;
  const created = crypto.randomUUID();
  sessionStorage.setItem(IDEMPOTENCY_KEY, created);
  return created;
}

export function RsvpForm({ dateFull }: { dateFull: string }) {
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<RsvpRecord | null>(null);
  const [primary, setPrimary] = useState("");
  const [guest, setGuest] = useState("");
  const [plusOne, setPlusOne] = useState<"yes" | "no" | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSaved(readStoredReply());
    setReady(true);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");

    if (plusOne === null) {
      setError("Let us know if you are bringing someone with you.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: ensureIdempotencyKey(),
          primaryInstagram: primary,
          hasPlusOne: plusOne === "yes",
          guestInstagram: plusOne === "yes" ? guest : null,
        }),
      });
      const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string; submission?: RsvpRecord } | null;

      if (!response.ok || !body?.ok || !body.submission) {
        setError(messageFor(body?.error, "We couldn't save your reply. Please try again."));
        setSubmitting(false);
        return;
      }

      sessionStorage.setItem(SUCCESS_KEY, JSON.stringify(body.submission));
      setSaved(body.submission);
      setSubmitting(false);
    } catch {
      setError("We couldn't reach the guest list. Please try again in a moment.");
      setSubmitting(false);
    }
  }

  if (!ready) {
    return <div className="form-wait" aria-hidden="true" />;
  }

  if (saved) {
    return (
      <div className="success-card" role="status">
        <p className="eyebrow">Attendance confirmed</p>
        <h3>We will be saving {saved.totalAttendees === 1 ? "your place" : "your places"}.</h3>
        <p className="success-handle">{formatHandle(saved.primaryInstagram)}</p>
        {saved.guestInstagram ? <p className="success-guest">with {formatHandle(saved.guestInstagram)}</p> : <p className="success-guest">Just you</p>}
        <p className="success-count">
          {saved.totalAttendees} {saved.totalAttendees === 1 ? "person" : "people"} from this reply
        </p>
        <p className="success-when">
          {dateFull}
          <br />
          {eventConfig.venue}
        </p>
      </div>
    );
  }

  const seats = plusOne === "yes" ? 2 : plusOne === "no" ? 1 : null;

  return (
    <form className="rsvp-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="primary-instagram">Instagram username</label>
        <input
          id="primary-instagram"
          name="primaryInstagram"
          placeholder="@username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={40}
          value={primary}
          onChange={(event) => setPrimary(event.target.value)}
          aria-invalid={Boolean(error) && !primary.trim()}
          required
        />
        <p className="field-hint">This is the Instagram account the invitation was sent to.</p>
      </div>

      <fieldset className="plus-one">
        <legend>Are you bringing someone with you?</legend>
        <div className="choices">
          <label className={plusOne === "yes" ? "choice is-selected" : "choice"}>
            <input
              type="radio"
              name="plusOne"
              value="yes"
              checked={plusOne === "yes"}
              onChange={() => setPlusOne("yes")}
            />
            Yes
          </label>
          <label className={plusOne === "no" ? "choice is-selected" : "choice"}>
            <input
              type="radio"
              name="plusOne"
              value="no"
              checked={plusOne === "no"}
              onChange={() => setPlusOne("no")}
            />
            No
          </label>
        </div>
      </fieldset>

      {plusOne === "yes" ? (
        <div className="field guest-field">
          <label htmlFor="guest-instagram">Instagram username of your guest</label>
          <input
            id="guest-instagram"
            name="guestInstagram"
            placeholder="@guest_username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={40}
            value={guest}
            onChange={(event) => setGuest(event.target.value)}
            required
          />
          <p className="field-hint">One additional guest.</p>
        </div>
      ) : null}

      {seats ? (
        <p className="seat-note" aria-live="polite">
          You are confirming {seats} {seats === 1 ? "person" : "people"}.
        </p>
      ) : null}

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button type="submit" className="confirm-button" disabled={submitting}>
        {submitting ? "Confirming…" : "Confirm Attendance"}
      </button>
    </form>
  );
}
