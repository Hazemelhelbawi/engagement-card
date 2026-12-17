import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { accountsMatchRsvps, summarize } from "./stats.ts";
import type { InstagramAccountRecord, RsvpRecord } from "../types/rsvp.ts";

const alone: RsvpRecord = {
  id: "RSVP-0000000001",
  primaryName: "Manel",
  primaryInstagram: "manel123",
  primaryInstagramUrl: "https://www.instagram.com/manel123/",
  guestName: null,
  guestInstagram: null,
  guestInstagramUrl: null,
  hasPlusOne: false,
  totalAttendees: 1,
  submittedAt: "2027-01-21 10:00",
};

const pair: RsvpRecord = {
  id: "RSVP-0000000002",
  primaryName: "Ahmed",
  primaryInstagram: "ahmed123",
  primaryInstagramUrl: "https://www.instagram.com/ahmed123/",
  guestName: "Mohamed",
  guestInstagram: "mohamed456",
  guestInstagramUrl: "https://www.instagram.com/mohamed456/",
  hasPlusOne: true,
  totalAttendees: 2,
  submittedAt: "2027-01-20 18:04",
};

describe("summarize", () => {
  it("counts people from the stored attendance totals", () => {
    assert.deepEqual(summarize([pair, alone]), {
      invitedAccounts: 2,
      confirmedAttendees: 3,
      bringingGuest: 1,
      attendingAlone: 1,
    });
  });
});

describe("accountsMatchRsvps", () => {
  it("matches a primary row and a separate guest row", () => {
    const accounts: InstagramAccountRecord[] = [
      {
        username: "ahmed123",
        fullName: "Ahmed",
        profileUrl: "https://www.instagram.com/ahmed123/",
        accountType: "Primary",
        associatedPrimary: null,
        submissionId: pair.id,
      },
      {
        username: "mohamed456",
        fullName: "Mohamed",
        profileUrl: "https://www.instagram.com/mohamed456/",
        accountType: "Additional Guest",
        associatedPrimary: "ahmed123",
        submissionId: pair.id,
      },
      {
        username: "manel123",
        fullName: "Manel",
        profileUrl: "https://www.instagram.com/manel123/",
        accountType: "Primary",
        associatedPrimary: null,
        submissionId: alone.id,
      },
    ];
    assert.equal(accountsMatchRsvps([pair, alone], accounts), true);
  });

  it("flags a missing guest account", () => {
    assert.equal(
      accountsMatchRsvps([pair], [
        {
          username: "ahmed123",
          fullName: "Ahmed",
          profileUrl: "https://www.instagram.com/ahmed123/",
          accountType: "Primary",
          associatedPrimary: null,
          submissionId: pair.id,
        },
      ]),
      false,
    );
  });
});
