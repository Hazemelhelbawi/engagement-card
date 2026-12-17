import { cookies } from "next/headers";
import { getAdminEnv } from "@/lib/env";
import { jsonError } from "@/lib/http";
import { COOKIE_NAME, readSession } from "@/lib/session";

export async function requireAdmin() {
  const adminEnv = getAdminEnv();
  if (!adminEnv) {
    return { ok: false as const, response: jsonError("not_configured", 503) };
  }

  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const signedIn = await readSession(token, adminEnv.sessionSecret);
  if (!signedIn) {
    return { ok: false as const, response: jsonError("unauthorized", 401) };
  }
  return { ok: true as const };
}
