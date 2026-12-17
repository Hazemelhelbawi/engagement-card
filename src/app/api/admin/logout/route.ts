import { jsonError, jsonOk } from "@/lib/http";
import { isSameOrigin } from "@/lib/origin";
import { sessionCookieOptions } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("forbidden", 403);

  const response = jsonOk();
  response.cookies.set({ ...sessionCookieOptions(0), value: "" });
  return response;
}
