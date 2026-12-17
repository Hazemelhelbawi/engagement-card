import { requireAdmin } from "@/lib/admin-session";
import { jsonError, jsonOk, publicError, statusForError } from "@/lib/http";
import { isSameOrigin } from "@/lib/origin";
import { accountsMatchRsvps, summarize } from "@/lib/stats";
import { listGuestBook, SheetsError } from "@/lib/sheets";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isSameOrigin(request)) return jsonError("forbidden", 403);

  const session = await requireAdmin();
  if (!session.ok) return session.response;

  try {
    const book = await listGuestBook();
    return jsonOk({
      rsvps: book.rsvps,
      accounts: book.accounts,
      stats: summarize(book.rsvps),
      synced: accountsMatchRsvps(book.rsvps, book.accounts),
    });
  } catch (error) {
    const code = publicError(error instanceof SheetsError ? error.code : "server_error");
    console.error("Guest list read failed", code);
    return jsonError(code, statusForError(code));
  }
}
