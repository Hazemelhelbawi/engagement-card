"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { eventConfig } from "@/config/event";
import { formatDisplayName, formatHandle } from "@/lib/instagram";
import { deskMessageFor } from "@/lib/messages";
import type { GuestStats, InstagramAccountRecord, RsvpRecord } from "@/types/rsvp";

type DeskData = {
  rsvps: RsvpRecord[];
  accounts: InstagramAccountRecord[];
  stats: GuestStats;
  synced: boolean;
};

type AttendanceFilter = "all" | "alone" | "guest";
type DateSort = "newest" | "oldest";
type DeskView = "replies" | "accounts";

function matchesQuery(values: Array<string | null | undefined>, query: string) {
  const needle = query.trim().toLowerCase().replace(/^@+/, "");
  if (!needle) return true;
  return values.some((value) => value?.toLowerCase().includes(needle));
}

function dateLabel(value: string) {
  return value.slice(0, 10);
}

export function Dashboard() {
  const [data, setData] = useState<DeskData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("server_error");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AttendanceFilter>("all");
  const [sort, setSort] = useState<DateSort>("newest");
  const [view, setView] = useState<DeskView>("replies");
  const [pendingDelete, setPendingDelete] = useState<RsvpRecord | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState<"rsvps" | "accounts" | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");

    async function load() {
      try {
        const response = await fetch("/api/admin/rsvps", { cache: "no-store", signal: controller.signal });
        if (response.status === 401) {
          window.location.assign("/admin/login");
          return;
        }
        const body = (await response.json().catch(() => null)) as (DeskData & { ok?: boolean; error?: string }) | null;
        if (!response.ok || !body?.ok) {
          setError(body?.error || "server_error");
          setStatus("error");
          return;
        }
        setData({
          rsvps: body.rsvps,
          accounts: body.accounts,
          stats: body.stats,
          synced: body.synced,
        });
        setStatus("ready");
      } catch (loadError) {
        if (loadError instanceof DOMException && loadError.name === "AbortError") return;
        setError("unreachable");
        setStatus("error");
      }
    }

    void load();
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pendingDelete && !dialog.open) dialog.showModal();
    if (!pendingDelete && dialog.open) dialog.close();
  }, [pendingDelete]);

  const visibleRsvps = useMemo(() => {
    const rows = (data?.rsvps ?? []).filter((row) => {
      if (filter === "alone" && row.hasPlusOne) return false;
      if (filter === "guest" && !row.hasPlusOne) return false;
      return matchesQuery(
        [row.primaryName, row.primaryInstagram, row.guestName, row.guestInstagram, row.id],
        query,
      );
    });
    rows.sort((a, b) => {
      const byDate = a.submittedAt.localeCompare(b.submittedAt) || a.id.localeCompare(b.id);
      return sort === "newest" ? -byDate : byDate;
    });
    return rows;
  }, [data?.rsvps, filter, query, sort]);

  const visibleAccounts = useMemo(() => {
    const order = new Map(visibleRsvps.map((row, index) => [row.id, index]));
    const known = new Set((data?.rsvps ?? []).map((row) => row.id));
    return (data?.accounts ?? [])
      .filter((account) => {
        const inView = order.has(account.submissionId);
        const orphan = !known.has(account.submissionId);
        if (!inView && !(filter === "all" && orphan)) return false;
        return matchesQuery(
          [account.fullName, account.username, account.associatedPrimary, account.submissionId],
          query,
        );
      })
      .sort((a, b) => {
        const bySubmission = (order.get(a.submissionId) ?? 9999) - (order.get(b.submissionId) ?? 9999);
        if (bySubmission !== 0) return bySubmission;
        if (a.accountType === b.accountType) return a.username.localeCompare(b.username);
        return a.accountType === "Primary" ? -1 : 1;
      });
  }, [data?.accounts, data?.rsvps, filter, query, visibleRsvps]);

  async function download(kind: "rsvps" | "accounts") {
    setExporting(kind);
    try {
      const response = await fetch(`/api/admin/export?view=${kind}`, { cache: "no-store" });
      if (response.status === 401) {
        window.location.assign("/admin/login");
        return;
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error || "server_error");
        setStatus("error");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = kind === "rsvps" ? "rsvp-submissions.csv" : "instagram-accounts.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("unreachable");
      setStatus("error");
    } finally {
      setExporting(null);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const response = await fetch(`/api/admin/rsvps/${pendingDelete.id}`, { method: "DELETE" });
      const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !body?.ok) {
        setDeleteError(deskMessageFor(body?.error, "The reply could not be removed."));
        setDeleting(false);
        return;
      }
      setPendingDelete(null);
      setDeleting(false);
      setReloadKey((value) => value + 1);
    } catch {
      setDeleteError("The reply could not be removed.");
      setDeleting(false);
    }
  }

  async function signOut() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.assign("/admin/login");
  }

  const stats = data?.stats;

  return (
    <main className="desk">
      <header className="desk-header">
        <div>
          <p className="eyebrow">Guest list</p>
          <h1>
            {eventConfig.couple.first} & {eventConfig.couple.second}
          </h1>
          <p className="desk-subtitle">Engagement celebration · February 4, 2027 · {eventConfig.venue}</p>
        </div>
        <div className="desk-actions">
          <button type="button" className="text-button" onClick={() => setReloadKey((value) => value + 1)} disabled={status === "loading"}>
            Refresh
          </button>
          <button type="button" className="text-button" onClick={() => download("rsvps")} disabled={status !== "ready" || exporting !== null}>
            {exporting === "rsvps" ? "Exporting…" : "Export RSVPs"}
          </button>
          <button type="button" className="text-button" onClick={() => download("accounts")} disabled={status !== "ready" || exporting !== null}>
            {exporting === "accounts" ? "Exporting…" : "Export accounts"}
          </button>
          <button type="button" className="text-button" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>

      {status === "loading" ? (
        <div className="desk-loading" aria-live="polite">
          <p className="sr-only">Loading the guest list</p>
          <div className="skeleton headcount-skeleton" />
          <div className="stat-grid">
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        </div>
      ) : null}

      {status === "error" ? (
        <section className="desk-panel" role="alert">
          <h2>The guest list could not be read</h2>
          <p>{deskMessageFor(error, "Check the Apps Script connection and try again.")}</p>
          <button type="button" className="confirm-button" onClick={() => setReloadKey((value) => value + 1)}>
            Try again
          </button>
        </section>
      ) : null}

      {status === "ready" && stats ? (
        <>
          <section className="headcount" aria-live="polite">
            <p className="eyebrow">Confirmed headcount</p>
            <p className="headcount-number">{stats.confirmedAttendees}</p>
            <p>{stats.confirmedAttendees === 1 ? "person" : "people"}</p>
          </section>

          <section className="stat-grid" aria-label="RSVP summary">
            <article>
              <p>Invited accounts</p>
              <strong>{stats.invitedAccounts}</strong>
            </article>
            <article>
              <p>Confirmed attendees</p>
              <strong>{stats.confirmedAttendees}</strong>
            </article>
            <article>
              <p>Bringing a guest</p>
              <strong>{stats.bringingGuest}</strong>
            </article>
            <article>
              <p>Attending alone</p>
              <strong>{stats.attendingAlone}</strong>
            </article>
          </section>
          <p className="desk-note">Totals are counted from the spreadsheet, including replies hidden by the current search.</p>
          {data && !data.synced ? (
            <p className="sync-warning" role="status">
              The two sheets do not match. Avoid editing them by hand while guests are replying, then refresh.
            </p>
          ) : null}

          <div className="desk-toolbar">
            <div className="view-switch" role="tablist" aria-label="Guest list views">
              <button type="button" role="tab" aria-selected={view === "replies"} className={view === "replies" ? "is-selected" : ""} onClick={() => setView("replies")}>
                RSVP submissions
              </button>
              <button type="button" role="tab" aria-selected={view === "accounts"} className={view === "accounts" ? "is-selected" : ""} onClick={() => setView("accounts")}>
                Instagram accounts
              </button>
            </div>
            <label className="toolbar-field">
              <span>Search</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="@username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>
            <label className="toolbar-field">
              <span>Attendance</span>
              <select value={filter} onChange={(event) => setFilter(event.target.value as AttendanceFilter)}>
                <option value="all">All replies</option>
                <option value="alone">Attending alone</option>
                <option value="guest">Bringing a guest</option>
              </select>
            </label>
            <label className="toolbar-field">
              <span>Date</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as DateSort)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
          </div>

          {view === "replies" ? (
            <section aria-labelledby="replies-heading">
              <h2 id="replies-heading" className="sr-only">
                RSVP submissions
              </h2>
              {visibleRsvps.length === 0 ? (
                <p className="empty-state">{data?.rsvps.length ? "No replies match this search." : "No replies yet."}</p>
              ) : (
                <div className="record-list">
                  <div className="record record-head" aria-hidden="true">
                    <span>#</span>
                    <span>Primary guest</span>
                    <span>Additional guest</span>
                    <span>Total People</span>
                    <span>RSVP Date</span>
                    <span />
                  </div>
                  {visibleRsvps.map((row, index) => (
                    <article className="record" key={row.id}>
                      <p>
                        <span className="field-label">#</span>
                        {index + 1}
                      </p>
                      <p>
                        <span className="field-label">Primary guest</span>
                        <strong>{formatDisplayName(row.primaryName)}</strong>
                        <br />
                        {formatHandle(row.primaryInstagram)}
                        <br />
                        <a className="ig-link" href={row.primaryInstagramUrl} target="_blank" rel="noopener noreferrer">
                          Instagram
                        </a>
                      </p>
                      <p>
                        <span className="field-label">Additional guest</span>
                        {row.guestInstagram ? (
                          <>
                            <strong>{formatDisplayName(row.guestName)}</strong>
                            <br />
                            {formatHandle(row.guestInstagram)}
                            <br />
                            {row.guestInstagramUrl ? (
                              <a className="ig-link" href={row.guestInstagramUrl} target="_blank" rel="noopener noreferrer">
                                Instagram
                              </a>
                            ) : null}
                          </>
                        ) : (
                          "—"
                        )}
                      </p>
                      <p>
                        <span className="field-label">Total People</span>
                        {row.totalAttendees}
                      </p>
                      <p>
                        <span className="field-label">RSVP Date</span>
                        <time dateTime={row.submittedAt} title={row.submittedAt}>
                          {dateLabel(row.submittedAt)}
                        </time>
                      </p>
                      <p className="record-action">
                        <button type="button" className="text-button danger" onClick={() => { setDeleteError(""); setPendingDelete(row); }}>
                          Remove
                        </button>
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <section aria-labelledby="accounts-heading">
              <h2 id="accounts-heading" className="sr-only">
                Instagram accounts
              </h2>
              {visibleAccounts.length === 0 ? (
                <p className="empty-state">{data?.accounts.length ? "No accounts match this search." : "No Instagram accounts yet."}</p>
              ) : (
                <div className="record-list accounts">
                  <div className="record record-head" aria-hidden="true">
                    <span>Guest</span>
                    <span>Invitation Type</span>
                    <span>Associated primary</span>
                  </div>
                  {visibleAccounts.map((account) => (
                    <article className="record" key={`${account.submissionId}-${account.username}`}>
                      <p>
                        <span className="field-label">Guest</span>
                        <strong>{formatDisplayName(account.fullName)}</strong>
                        <br />
                        {formatHandle(account.username)}
                        <br />
                        <a className="ig-link" href={account.profileUrl} target="_blank" rel="noopener noreferrer">
                          Instagram
                        </a>
                      </p>
                      <p>
                        <span className="field-label">Invitation Type</span>
                        {account.accountType}
                      </p>
                      <p>
                        <span className="field-label">Associated primary</span>
                        {formatHandle(account.associatedPrimary)}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      ) : null}

      <dialog
        ref={dialogRef}
        className="modal"
        onClose={() => {
          if (!deleting) setPendingDelete(null);
        }}
      >
        <p className="eyebrow">Remove reply</p>
        <h2>
          Remove {formatDisplayName(pendingDelete?.primaryName)} ({formatHandle(pendingDelete?.primaryInstagram)})?
        </h2>
        <p>
          This removes the invited account and the additional guest, if there is one, from both sheets. They can reply again after reopening the invitation.
        </p>
        {deleteError ? (
          <p className="form-error" role="alert">
            {deleteError}
          </p>
        ) : null}
        <div className="modal-actions">
          <button type="button" className="text-button" onClick={() => setPendingDelete(null)} disabled={deleting}>
            Keep reply
          </button>
          <button type="button" className="confirm-button" onClick={confirmDelete} disabled={deleting}>
            {deleting ? "Removing…" : "Remove reply"}
          </button>
        </div>
      </dialog>
    </main>
  );
}
