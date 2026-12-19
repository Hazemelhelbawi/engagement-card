import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildGoogleCalendarUrl,
  calendarDaysUntil,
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
});