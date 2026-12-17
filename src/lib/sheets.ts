import { getAppsScriptEnv } from "./env";
import { instagramProfileUrl, normalizeInstagram } from "./instagram";
import { normalizePersonName } from "./person-name";
import type { GuestBook, InstagramAccountRecord, RsvpInput, RsvpRecord } from "../types/rsvp";

const ALLOWED_SCRIPT_HOSTS = new Set(["script.google.com", "script.googleusercontent.com"]);

export class SheetsError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.name = "SheetsError";
    this.code = code;
  }
}

type FetchLike = typeof fetch;

type ScriptSuccess = {
  ok: true;
  submission?: unknown;
  rsvps?: unknown;
  accounts?: unknown;
  deletedId?: unknown;
};

const inflight = new Map<string, Promise<RsvpRecord>>();

function stringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

type SubmissionFallbacks = {
  primaryName?: string;
  guestName?: string | null;
};

export function parseSubmission(input: unknown, fallbacks?: SubmissionFallbacks): RsvpRecord {
  if (!input || typeof input !== "object") throw new SheetsError("server_error");
  const row = input as Record<string, unknown>;
  const id = stringValue(row.id);
  const primary = normalizeInstagram(row.primaryInstagram);
  if (!id || !primary) throw new SheetsError("server_error");

  let primaryName = normalizePersonName(row.primaryName) ?? stringValue(row.primaryName);
  if (!primaryName && fallbacks?.primaryName) {
    primaryName = normalizePersonName(fallbacks.primaryName) ?? stringValue(fallbacks.primaryName);
  }
  if (!primaryName) throw new SheetsError("server_error");

  const hasPlusOne = row.hasPlusOne === true;
  const guest = hasPlusOne ? normalizeInstagram(row.guestInstagram) : null;
  if (hasPlusOne && !guest) throw new SheetsError("server_error");

  let guestName = hasPlusOne ? normalizePersonName(row.guestName) ?? stringValue(row.guestName) : null;
  if (hasPlusOne && !guestName && fallbacks?.guestName) {
    guestName = normalizePersonName(fallbacks.guestName) ?? stringValue(fallbacks.guestName);
  }
  if (hasPlusOne && !guestName) throw new SheetsError("server_error");

  const totalAttendees = row.totalAttendees === 1 || row.totalAttendees === 2
    ? row.totalAttendees
    : hasPlusOne
      ? 2
      : 1;

  const primaryInstagramUrl = stringValue(row.primaryInstagramUrl) || instagramProfileUrl(primary);
  const guestInstagramUrl = guest
    ? stringValue(row.guestInstagramUrl) || instagramProfileUrl(guest)
    : null;

  return {
    id,
    primaryName,
    primaryInstagram: primary,
    primaryInstagramUrl,
    guestName,
    guestInstagram: guest,
    guestInstagramUrl,
    hasPlusOne,
    totalAttendees,
    submittedAt: stringValue(row.submittedAt),
  };
}

export function parseGuestBook(input: { rsvps?: unknown; accounts?: unknown }): GuestBook {
  if (!Array.isArray(input.rsvps) || !Array.isArray(input.accounts)) {
    throw new SheetsError("server_error");
  }

  return {
    rsvps: input.rsvps.flatMap((row) => {
      const parsed = parseListedRsvp(row);
      return parsed ? [parsed] : [];
    }),
    accounts: input.accounts.flatMap((row) => {
      const parsed = parseAccount(row);
      return parsed ? [parsed] : [];
    }),
  };
}

function parseListedRsvp(input: unknown): RsvpRecord | null {
  if (!input || typeof input !== "object") return null;
  const row = input as Record<string, unknown>;
  const id = stringValue(row.id);
  const primary = normalizeInstagram(row.primaryInstagram);
  if (!id || !primary) return null;

  const primaryName = normalizePersonName(row.primaryName) ?? stringValue(row.primaryName);
  const hasPlusOne = row.hasPlusOne === true;
  const guest = hasPlusOne ? normalizeInstagram(row.guestInstagram) : null;
  const guestName = hasPlusOne ? normalizePersonName(row.guestName) ?? stringValue(row.guestName) : null;
  const totalValue = typeof row.totalAttendees === "number" ? row.totalAttendees : Number(row.totalAttendees);
  const primaryInstagramUrl = stringValue(row.primaryInstagramUrl) || instagramProfileUrl(primary);
  const guestInstagramUrl = guest
    ? stringValue(row.guestInstagramUrl) || instagramProfileUrl(guest)
    : null;

  return {
    id,
    primaryName,
    primaryInstagram: primary,
    primaryInstagramUrl,
    guestName,
    guestInstagram: guest,
    guestInstagramUrl,
    hasPlusOne,
    totalAttendees: Number.isFinite(totalValue) ? totalValue : hasPlusOne ? 2 : 1,
    submittedAt: stringValue(row.submittedAt),
  };
}

function parseAccount(input: unknown): InstagramAccountRecord | null {
  if (!input || typeof input !== "object") return null;
  const row = input as Record<string, unknown>;
  const username = normalizeInstagram(row.username);
  const submissionId = stringValue(row.submissionId);
  const accountType = stringValue(row.accountType);
  if (!username || !submissionId || !accountType) return null;

  const associated = stringValue(row.associatedPrimary);
  const fullName = stringValue(row.fullName);
  const profileUrl = stringValue(row.profileUrl) || instagramProfileUrl(username);
  return {
    username,
    fullName,
    profileUrl,
    accountType,
    associatedPrimary: associated ? normalizeInstagram(associated) : null,
    submissionId,
  };
}

/**
 * Apps Script web apps POST to script.google.com, then 302 to an echo URL on
 * script.googleusercontent.com. That second hop must be GET (POST returns 405).
 */
export async function postToAppsScript(payload: Record<string, unknown>, fetchImpl: FetchLike = fetch) {
  const config = getAppsScriptEnv();
  if (!config) throw new SheetsError("not_configured");

  const endpoint = new URL(config.url);
  const secret = config.secret;
  if (!ALLOWED_SCRIPT_HOSTS.has(endpoint.hostname)) {
    throw new SheetsError("not_configured");
  }

  const body = JSON.stringify({ ...payload, secret });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  try {
    let response = await fetchImpl(endpoint.toString(), {
      method: "POST",
      redirect: "manual",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
      cache: "no-store",
      signal: controller.signal,
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new SheetsError("unreachable");
      const next = new URL(location, endpoint);
      if (next.protocol !== "https:" || !ALLOWED_SCRIPT_HOSTS.has(next.hostname)) {
        throw new SheetsError("unreachable");
      }
      response = await fetchImpl(next.toString(), {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        signal: controller.signal,
      });
    }

    if (!response || response.status < 200 || response.status >= 300) {
      throw new SheetsError("unreachable");
    }

    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new SheetsError("unreachable");
    }

    if (!data || typeof data !== "object" || !("ok" in data)) {
      throw new SheetsError("unreachable");
    }

    const record = data as { ok: boolean; error?: string };
    if (!record.ok) throw new SheetsError(typeof record.error === "string" ? record.error : "server_error");
    return data as ScriptSuccess;
  } catch (error) {
    if (error instanceof SheetsError) throw error;
    if (error instanceof Error && error.name === "AbortError") throw new SheetsError("timeout");
    throw new SheetsError("unreachable");
  } finally {
    clearTimeout(timeout);
  }
}

async function sendSubmission(input: RsvpInput & { idempotencyKey: string }, fetchImpl: FetchLike) {
  const data = await postToAppsScript(
    {
      action: "submit",
      idempotencyKey: input.idempotencyKey,
      primaryName: input.primaryName,
      primaryInstagram: input.primaryInstagram,
      hasPlusOne: input.hasPlusOne,
      guestName: input.guestName,
      guestInstagram: input.guestInstagram,
    },
    fetchImpl,
  );
  return parseSubmission(data.submission, {
    primaryName: input.primaryName,
    guestName: input.guestName,
  });
}

export function submitRsvp(input: RsvpInput & { idempotencyKey: string }, fetchImpl: FetchLike = fetch) {
  const existing = inflight.get(input.idempotencyKey);
  if (existing) return existing;

  const promise = sendSubmission(input, fetchImpl).finally(() => {
    inflight.delete(input.idempotencyKey);
  });
  inflight.set(input.idempotencyKey, promise);
  return promise;
}

export async function listGuestBook(fetchImpl: FetchLike = fetch) {
  const data = await postToAppsScript({ action: "list" }, fetchImpl);
  return parseGuestBook(data);
}

export async function deleteRsvp(id: string, fetchImpl: FetchLike = fetch) {
  const data = await postToAppsScript({ action: "delete", id }, fetchImpl);
  if (data.deletedId !== id) throw new SheetsError("server_error");
}
