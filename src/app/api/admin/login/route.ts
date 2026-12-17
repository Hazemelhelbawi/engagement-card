import { getAdminEnv } from "@/lib/env";
import { passwordsMatch } from "@/lib/password";
import { jsonError, jsonOk } from "@/lib/http";
import { clientIp, isSameOrigin } from "@/lib/origin";
import { rateLimit } from "@/lib/rate-limit";
import { createSessionToken, sessionCookieOptions } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("forbidden", 403);

  const adminEnv = getAdminEnv();
  if (!adminEnv) return jsonError("not_configured", 503);
  const { password, sessionSecret: secret } = adminEnv;

  const ip = clientIp(request);
  const limit = rateLimit(`admin-login:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.ok) {
    return jsonError("rate_limited", 429, { "Retry-After": String(limit.retryAfterSeconds) });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("unauthorized", 401);
  }

  const submitted = body && typeof body === "object" ? (body as { password?: unknown }).password : undefined;
  if (typeof submitted !== "string" || submitted.length === 0 || submitted.length > 200) {
    return jsonError("unauthorized", 401);
  }

  if (!passwordsMatch(submitted, password)) return jsonError("unauthorized", 401);

  const token = await createSessionToken(secret);
  const response = jsonOk();
  response.cookies.set({ ...sessionCookieOptions(), value: token });
  return response;
}
