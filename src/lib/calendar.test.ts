import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildGoogleCalendarUrl,
  calendarDaysUntil,
  countdownPartsUntil,
  eventCountdownStart,
  getEventStart,
  parseTimeLabel,
} from "./calendar.ts";

describe("calendar helpers", () => {
  it("parses 12-hour times", () => {
    assert.deepEqual(parseTimeLabel("7:30 PM"), { hours: 19, minutes: 30 });
    assert.equal(parseTimeLabel("bad"), null);
  });

  it("builds an all-day Google Calendar link", () => {
    const url = buildGoogleCalendarUrl({
      title: "Ahmed & Manel",
      dateIso: "2027-02-04",
      timeLabel: "",
      venue: "Pipe & Vibe",
      mapsUrl: "https://maps.example",
      dateFull: "Thursday, February 4, 2027",
    });

    const query = new URL(url).searchParams;
    assert.equal(query.get("action"), "TEMPLATE");
    assert.equal(query.get("dates"), "20270204/20270205");
    assert.equal(query.get("ctz"), "Africa/Cairo");
  });

  it("counts calendar days until the event", () => {
    const start = getEventStart("2027-02-04", "");
    const now = new Date(2027, 1, 1, 12, 0, 0, 0);
    assert.equal(calendarDaysUntil(start, now), 3);
  });

  it("counts down days, hours, and minutes to the Cairo celebration time", () => {
    const start = eventCountdownStart("2027-02-04", "8:30 PM");
    const offset = 47 * 86_400_000 + 5 * 3_600_000 + 12 * 60_000;
    const now = new Date(start.getTime() - offset);

    assert.deepEqual(countdownPartsUntil(start, now), {
      phase: "upcoming",
      days: 47,
      hours: 5,
      minutes: 12,
    });
  });

  it("returns zeroed parts after the celebration starts", () => {
    const start = eventCountdownStart("2027-02-04", "8:30 PM");
    const now = new Date(start.getTime() + 60_000);

    assert.deepEqual(countdownPartsUntil(start, now), {
      phase: "started",
      days: 0,
      hours: 0,
      minutes: 0,
    });
  });
});