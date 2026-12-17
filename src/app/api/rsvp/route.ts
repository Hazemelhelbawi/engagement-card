import { jsonError, publicError, statusForError } from "@/lib/http";
import { clientIp, isSameOrigin } from "@/lib/origin";
import { rateLimit } from "@/lib/rate-limit";
import { SheetsError, submitRsvp } from "@/lib/sheets";
import { isIdempotencyKey, validateRsvpInput } from "@/lib/validate-rsvp";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("forbidden", 403);

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return jsonError("invalid_body", 415);

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 4000) return jsonError("invalid_body", 413);

  const ip = clientIp(request);
  const ipLimit = rateLimit(`rsvp:ip:${ip}`, 8, 15 * 60 * 1000);
  const globalLimit = rateLimit("rsvp:global", 60, 10 * 60 * 1000);
  if (!ipLimit.ok || !globalLimit.ok) {
    const retryAfter = !ipLimit.ok
      ? ipLimit.retryAfterSeconds
      : !globalLimit.ok
        ? globalLimit.retryAfterSeconds
        : 30;
    return jsonError("rate_limited", 429, { "Retry-After": String(retryAfter) });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("invalid_body", 400);
  }

  if (!body || typeof body !== "object" || !isIdempotencyKey((body as { idempotencyKey?: unknown }).idempotencyKey)) {
    return jsonError("invalid_body", 400);
  }

  const parsed = validateRsvpInput(body);
  if (!parsed.ok) return jsonError(parsed.error, statusForError(parsed.error));

  const nameLimit = rateLimit(`rsvp:name:${parsed.value.primaryInstagram}`, 6, 60 * 60 * 1000);
  if (!nameLimit.ok) {
    return jsonError("rate_limited", 429, { "Retry-After": String(nameLimit.retryAfterSeconds) });
  }

  try {
    const submission = await submitRsvp({
      ...parsed.value,
      idempotencyKey: (body as { idempotencyKey: string }).idempotencyKey,
    });
    return Response.json(
      { ok: true, submission },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const code = publicError(error instanceof SheetsError ? error.code : "server_error");
    console.error("RSVP submission failed", code);
    const status = statusForError(code);
    const headers = status === 429 ? { "Retry-After": "30" } : undefined;
    return jsonError(code, status, headers);
  }
}
