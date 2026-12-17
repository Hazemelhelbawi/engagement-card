import { requireAdmin } from "@/lib/admin-session";
import { jsonError, jsonOk, publicError, statusForError } from "@/lib/http";
import { isSameOrigin } from "@/lib/origin";
import { deleteRsvp, SheetsError } from "@/lib/sheets";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOrigin(request)) return jsonError("forbidden", 403);

  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await context.params;
  if (!/^RSVP-[A-Z0-9]{10}$/.test(id)) return jsonError("invalid_body", 400);

  try {
    await deleteRsvp(id);
    return jsonOk({ deletedId: id });
  } catch (error) {
    const code = publicError(error instanceof SheetsError ? error.code : "server_error");
    console.error("Guest list delete failed", code);
    return jsonError(code, statusForError(code));
  }
}
