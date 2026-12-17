import { requireAdmin } from "@/lib/admin-session";
import { toCsv } from "@/lib/csv";
import { formatDisplayName, formatHandle } from "@/lib/instagram";
import { jsonError, publicError, statusForError } from "@/lib/http";
import { isSameOrigin } from "@/lib/origin";
import { listGuestBook, SheetsError } from "@/lib/sheets";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isSameOrigin(request)) return jsonError("forbidden", 403);

  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const view = new URL(request.url).searchParams.get("view");
  if (view !== "rsvps" && view !== "accounts") return jsonError("invalid_body", 400);

  try {
    const book = await listGuestBook();
    const csv = view === "rsvps" ? rsvpCsv(book.rsvps) : accountCsv(book.accounts);
    const filename = view === "rsvps" ? "rsvp-submissions.csv" : "instagram-accounts.csv";

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const code = publicError(error instanceof SheetsError ? error.code : "server_error");
    console.error("Guest list export failed", code);
    return jsonError(code, statusForError(code));
  }
}

function rsvpCsv(rsvps: Awaited<ReturnType<typeof listGuestBook>>["rsvps"]) {
  return toCsv(
    [
      "ID",
      "Primary Name",
      "Primary Instagram",
      "Primary Instagram Link",
      "Additional Guest Name",
      "Additional Guest Instagram",
      "Additional Guest Instagram Link",
      "Has Plus One",
      "Total Attendees",
      "Submission Date",
    ],
    rsvps.map((row) => [
      row.id,
      formatDisplayName(row.primaryName),
      formatHandle(row.primaryInstagram),
      row.primaryInstagramUrl,
      row.guestName ? formatDisplayName(row.guestName) : "—",
      row.guestInstagram ? formatHandle(row.guestInstagram) : "—",
      row.guestInstagramUrl ?? "—",
      row.hasPlusOne ? "Yes" : "No",
      String(row.totalAttendees),
      row.submittedAt,
    ]),
  );
}

function accountCsv(accounts: Awaited<ReturnType<typeof listGuestBook>>["accounts"]) {
  return toCsv(
    ["Instagram Username", "Full Name", "Profile URL", "Account Type", "Associated Primary Account", "Submission ID"],
    accounts.map((row) => [
      formatHandle(row.username),
      formatDisplayName(row.fullName),
      row.profileUrl,
      row.accountType,
      row.associatedPrimary ? formatHandle(row.associatedPrimary) : "—",
      row.submissionId,
    ]),
  );
}