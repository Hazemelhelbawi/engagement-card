import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { listGuestBook, SheetsError, submitRsvp } from "./sheets.ts";

const sample = {
  id: "RSVP-ABCDE12345",
  primaryName: "Ahmed Ali",
  primaryInstagram: "ahmed123",
  primaryInstagramUrl: "https://www.instagram.com/ahmed123/",
  guestName: "Mohamed Hassan",
  guestInstagram: "mohamed456",
  guestInstagramUrl: "https://www.instagram.com/mohamed456/",
  hasPlusOne: true,
  totalAttendees: 2,
  submittedAt: "2027-01-20 18:04",
};

function scriptUrl() {
  process.env.APPS_SCRIPT_URL = "https://script.google.com/macros/s/test/exec";
  process.env.APPS_SCRIPT_SECRET = "local-test-secret";
}

describe("Google Sheets client", () => {
  it("GETs the Apps Script echo URL after the POST redirect", async () => {
    scriptUrl();
    const calls: Array<{ url: string; method?: string }> = [];
    const book = await listGuestBook(async (url, init) => {
      calls.push({ url: String(url), method: init?.method });
      if (String(url).includes("script.google.com/macros")) {
        assert.equal(init?.method, "POST");
        assert.match(String(init?.body), /local-test-secret/);
        return new Response(null, {
          status: 302,
          headers: { location: "https://script.googleusercontent.com/macros/echo" },
        });
      }
      assert.equal(init?.method, "GET");
      return Response.json({ ok: true, rsvps: [sample], accounts: [] });
    });
    assert.equal(calls.length, 2);
    assert.equal(book.rsvps[0]?.totalAttendees, 2);
    assert.equal(book.rsvps[0]?.guestInstagram, "mohamed456");
  });

  it("does not follow a redirect away from Google", async () => {
    scriptUrl();
    let calls = 0;
    await assert.rejects(
      () =>
        listGuestBook(async () => {
          calls += 1;
          return new Response(null, { status: 302, headers: { location: "https://evil.example/steal" } });
        }),
      (error: unknown) => error instanceof SheetsError && error.code === "unreachable",
    );
    assert.equal(calls, 1);
  });

  it("returns the script's duplicate error and collapses a double submit", async () => {
    scriptUrl();
    await assert.rejects(
      () =>
        submitRsvp(
          {
            idempotencyKey: "4f2a6c10-7c3e-4a1b-8d9e-123456789abc",
            primaryName: "Ahmed",
            primaryInstagram: "ahmed123",
            hasPlusOne: false,
            guestName: null,
            guestInstagram: null,
          },
          async () => Response.json({ ok: false, error: "duplicate_primary" }, { status: 200 }),
        ),
      (error: unknown) => error instanceof SheetsError && error.code === "duplicate_primary",
    );

    let calls = 0;
    const input = {
      idempotencyKey: "4f2a6c10-7c3e-4a1b-8d9e-123456789abd",
      primaryName: "Manel",
      primaryInstagram: "manel123",
      hasPlusOne: false,
      guestName: null,
      guestInstagram: null,
    };
    const fetchImpl: typeof fetch = async () => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 20));
      return Response.json({
        ok: true,
        submission: {
          ...sample,
          primaryName: "Manel",
          primaryInstagram: "manel123",
          primaryInstagramUrl: "https://www.instagram.com/manel123/",
          guestName: null,
          guestInstagram: null,
          guestInstagramUrl: null,
          hasPlusOne: false,
          totalAttendees: 1,
        },
      });
    };
    const [first, second] = await Promise.all([submitRsvp(input, fetchImpl), submitRsvp(input, fetchImpl)]);
    assert.equal(calls, 1);
    assert.equal(first.primaryInstagram, "manel123");
    assert.equal(second.totalAttendees, 1);
  });

  it("refuses a script URL that is not Google", async () => {
    process.env.APPS_SCRIPT_URL = "https://evil.example/exec";
    process.env.APPS_SCRIPT_SECRET = "local-test-secret";
    let calls = 0;
    await assert.rejects(
      () =>
        listGuestBook(async () => {
          calls += 1;
          return Response.json({ ok: true, rsvps: [], accounts: [] });
        }),
      (error: unknown) => error instanceof SheetsError && error.code === "not_configured",
    );
    assert.equal(calls, 0);
  });
});
