import { NextResponse } from "next/server";

export function jsonError(error: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json(
    { ok: false, error },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );
}

export function jsonOk(body: Record<string, unknown> = {}, status = 200) {
  return NextResponse.json(
    { ok: true, ...body },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

const PUBLIC_ERRORS = new Set([
  "duplicate_primary",
  "duplicate_guest",
  "invalid_name",
  "invalid_instagram",
  "guest_required",
  "guest_same_as_primary",
  "invalid_body",
  "rate_limited",
  "busy",
  "timeout",
  "not_configured",
  "unreachable",
  "unauthorized",
  "sheet_headers_invalid",
  "not_found",
  "server_error",
  "forbidden",
]);

export function publicError(code: string) {
  return PUBLIC_ERRORS.has(code) ? code : "server_error";
}

export function statusForError(code: string) {
  switch (code) {
    case "duplicate_primary":
    case "duplicate_guest":
      return 409;
    case "rate_limited":
    case "busy":
      return 429;
    case "unauthorized":
      return 401;
    case "forbidden":
      return 403;
    case "not_found":
      return 404;
    case "invalid_body":
    case "invalid_name":
    case "invalid_instagram":
    case "guest_required":
    case "guest_same_as_primary":
      return 400;
    case "not_configured":
    case "unreachable":
    case "timeout":
    case "sheet_headers_invalid":
      return 503;
    default:
      return 500;
  }
}
