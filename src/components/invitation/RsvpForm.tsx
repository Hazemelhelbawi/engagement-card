"use client";

import { FormEvent, useEffect, useState } from "react";
import { eventConfig } from "@/config/event";
import { formatDisplayName, formatHandle, instagramProfileUrl } from "@/lib/instagram";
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
    const primaryInstagram = parsed.primaryInstagram;
    return {
      id: typeof parsed.id === "string" ? parsed.id : "",
      primaryName: typeof parsed.primaryName === "string" ? parsed.primaryName : "",
      primaryInstagram,
      primaryInstagramUrl:
        typeof parsed.primaryInstagramUrl === "string"
          ? parsed.primaryInstagramUrl
          : instagramProfileUrl(primaryInstagram),
      guestName: typeof parsed.guestName === "string" ? parsed.guestName : null,
      guestInstagram: typeof parsed.guestInstagram === "string" ? parsed.guestInstagram : null,
      guestInstagramUrl:
        typeof parsed.guestInstagramUrl === "string"
          ? parsed.guestInstagramUrl
          : parsed.guestInstagram
            ? instagramProfileUrl(parsed.guestInstagram)
            : null,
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
  const [primaryName, setPrimaryName] = useState("");
  const [primaryLink, setPrimaryLink] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestLink, setGuestLink] = useState("");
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
          primaryName,
          primaryInstagram: primaryLink,
          hasPlusOne: plusOne === "yes",
          guestName: plusOne === "yes" ? guestName.trim() || null : null,
          guestInstagram: plusOne === "yes" ? guestLink.trim() || null : null,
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
        <p className="success-name">{formatDisplayName(saved.primaryName)}</p>
        <p className="success-handle">{formatHandle(saved.primaryInstagram)}</p>
        <p className="success-link">
          <a href={saved.primaryInstagramUrl} target="_blank" rel="noopener noreferrer">
            {saved.primaryInstagramUrl}
          </a>
        </p>
        {saved.hasPlusOne ? (
          saved.guestInstagram ? (
            <>
              <p className="success-guest">with {formatDisplayName(saved.guestName)}</p>
              <p className="success-handle">{formatHandle(saved.guestInstagram)}</p>
              {saved.guestInstagramUrl ? (
                <p className="success-link">
                  <a href={saved.guestInstagramUrl} target="_blank" rel="noopener noreferrer">
                    {saved.guestInstagramUrl}
                  </a>
                </p>
              ) : null}
            </>
          ) : (
            <p className="success-guest">With one guest</p>
          )
        ) : (
          <p className="success-guest">Just you</p>
        )}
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
        <label htmlFor="primary-name">Your full name</label>
        <input
          id="primary-name"
          name="primaryName"
          placeholder="Full name"
          autoComplete="name"
          maxLength={80}
          value={primaryName}
          onChange={(event) => setPrimaryName(event.target.value)}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="primary-instagram">Your Instagram profile link</label>
        <input
          id="primary-instagram"
          name="primaryInstagram"
          type="url"
          inputMode="url"
          placeholder="https://www.instagram.com/username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={200}
          value={primaryLink}
          onChange={(event) => setPrimaryLink(event.target.value)}
          aria-invalid={Boolean(error) && !primaryLink.trim()}
          required
        />
        <p className="field-hint">Paste the full link from the Instagram app or browser — the account this invitation was sent to.</p>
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
        <div className="guest-fields">
          <p className="field-hint plus-one-note">You are reserving a place for yourself and one guest. Their details below are optional.</p>
          <div className="field guest-field">
            <label htmlFor="guest-name">Guest&apos;s full name (optional)</label>
            <input
              id="guest-name"
              name="guestName"
              placeholder="Guest full name"
              autoComplete="name"
              maxLength={80}
              value={guestName}
              onChange={(event) => setGuestName(event.target.value)}
            />
          </div>
          <div className="field guest-field">
            <label htmlFor="guest-instagram">Guest&apos;s Instagram profile link (optional)</label>
            <input
              id="guest-instagram"
              name="guestInstagram"
              type="url"
              inputMode="url"
              placeholder="https://www.instagram.com/guest_username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={200}
              value={guestLink}
              onChange={(event) => setGuestLink(event.target.value)}
            />
          </div>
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