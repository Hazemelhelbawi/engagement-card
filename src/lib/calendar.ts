import { eventConfig } from "@/config/event";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

/** IANA timezone used for calendar links and countdown day boundaries. */
export const EVENT_TIMEZONE = "Africa/Cairo";

export type CountdownParts = {
  phase: "upcoming" | "started";
  days: number;
  hours: number;
  minutes: number;
};

type ParsedTime = {
  hours: number;
  minutes: number;
};

export function parseTimeLabel(label: string): ParsedTime | null {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label.trim());
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();

  if (hours < 1 || hours > 12 || minutes > 59) return null;
  if (period === "AM") {
    if (hours === 12) hours = 0;
  } else if (hours !== 12) {
    hours += 12;
  }

  return { hours, minutes };
}

function zonedParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  const hour = Number(parts.hour);
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: hour === 24 ? 0 : hour,
    minute: Number(parts.minute),
    second: Number(parts.second ?? 0),
  };
}

/** Wall-clock start instant for the event in the configured celebration timezone. */
export function getEventInstantInTimeZone(
  dateIso: string,
  timeLabel: string,
  timeZone = EVENT_TIMEZONE,
): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!match) {
    throw new Error("Invalid event date");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const time = parseTimeLabel(timeLabel) ?? { hours: 0, minutes: 0 };
  const wantedUtc = Date.UTC(year, month - 1, day, time.hours, time.minutes, 0);

  let utcMs = wantedUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const zoned = zonedParts(new Date(utcMs), timeZone);
    const zonedUtc = Date.UTC(zoned.year, zoned.month - 1, zoned.day, zoned.hour, zoned.minute, zoned.second);
    utcMs += wantedUtc - zonedUtc;
  }

  return new Date(utcMs);
}

export function eventCountdownStart(dateIso: string, timeLabel: string): Date {
  return getEventInstantInTimeZone(dateIso, timeLabel, EVENT_TIMEZONE);
}

export function countdownPartsUntil(start: Date, now = new Date()): CountdownParts {
  const diff = start.getTime() - now.getTime();
  if (diff <= 0) {
    return { phase: "started", days: 0, hours: 0, minutes: 0 };
  }

  let remaining = diff;
  const days = Math.floor(remaining / DAY_MS);
  remaining -= days * DAY_MS;
  const hours = Math.floor(remaining / HOUR_MS);
  remaining -= hours * HOUR_MS;
  const minutes = Math.floor(remaining / MINUTE_MS);

  return { phase: "upcoming", days, hours, minutes };
}

export function getEventStart(dateIso: string, timeLabel: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!match) {
    throw new Error("Invalid event date");
  }

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const time = parseTimeLabel(timeLabel);

  if (time) {
    return new Date(year, month, day, time.hours, time.minutes, 0, 0);
  }

  return new Date(year, month, day, 0, 0, 0, 0);
}

export function calendarDaysUntil(start: Date, now = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const eventDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  return Math.round((eventDay.getTime() - today.getTime()) / DAY_MS);
}

function formatLocalStamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}00`
  );
}

function formatIsoDay(iso: string): string {
  return iso.replaceAll("-", "");
}

function nextIsoDay(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) throw new Error("Invalid event date");
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  date.setUTCDate(date.getUTCDate() + 1);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
}

export type GoogleCalendarEvent = {
  title: string;
  dateIso: string;
  timeLabel: string;
  venue: string;
  mapsUrl: string;
  dateFull: string;
};

export function buildGoogleCalendarUrl(event: GoogleCalendarEvent): string {
  const time = parseTimeLabel(event.timeLabel);
  const details = [
    event.dateFull,
    event.timeLabel.trim() ? event.timeLabel.trim() : null,
    event.mapsUrl,
  ]
    .filter(Boolean)
    .join("\n");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    location: event.venue,
    details,
    ctz: EVENT_TIMEZONE,
  });

  if (time) {
    const start = getEventStart(event.dateIso, event.timeLabel);
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    params.set("dates", `${formatLocalStamp(start)}/${formatLocalStamp(end)}`);
  } else {
    params.set("dates", `${formatIsoDay(event.dateIso)}/${nextIsoDay(event.dateIso)}`);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function countdownCopy(days: number): { value: string; unit: string; hint: string } {
  if (days > 1) {
    return { value: String(days), unit: "days", hint: "until we celebrate" };
  }
  if (days === 1) {
    return { value: "1", unit: "day", hint: "until we celebrate" };
  }
  if (days === 0) {
    return { value: "Today", unit: "", hint: "is the day" };
  }
  return { value: String(Math.abs(days)), unit: days === -1 ? "day" : "days", hint: "since we celebrated" };
}

export function defaultCalendarTitle() {
  return `${eventConfig.couple.first} & ${eventConfig.couple.second} · ${eventConfig.eventType}`;
}