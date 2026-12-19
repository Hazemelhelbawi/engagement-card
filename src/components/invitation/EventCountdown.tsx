"use client";

import { useEffect, useMemo, useState } from "react";
import { eventConfig } from "@/config/event";
import {
  buildGoogleCalendarUrl,
  countdownPartsUntil,
  defaultCalendarTitle,
  eventCountdownStart,
  type CountdownParts,
} from "@/lib/calendar";

type EventCountdownProps = {
  timeLabel: string;
  dateFull: string;
  dateShort: string;
  weekday: string;
};

function unitLabel(value: number, singular: string, plural: string) {
  return value === 1 ? singular : plural;
}

function countdownAria(parts: CountdownParts) {
  if (parts.phase === "started") {
    return "The celebration has begun";
  }
  return `${parts.days} ${unitLabel(parts.days, "day", "days")}, ${parts.hours} ${unitLabel(parts.hours, "hour", "hours")}, ${parts.minutes} ${unitLabel(parts.minutes, "minute", "minutes")} until we celebrate`;
}

export function EventCountdown({ timeLabel, dateFull, dateShort, weekday }: EventCountdownProps) {
  const [parts, setParts] = useState<CountdownParts | null>(null);
  const time = timeLabel.trim();

  const calendarUrl = useMemo(
    () =>
      buildGoogleCalendarUrl({
        title: defaultCalendarTitle(),
        dateIso: eventConfig.dateIso,
        timeLabel,
        venue: eventConfig.venue,
        mapsUrl: eventConfig.mapsUrl,
        dateFull,
      }),
    [dateFull, timeLabel],
  );

  useEffect(() => {
    const start = eventCountdownStart(eventConfig.dateIso, timeLabel);

    function tick() {
      setParts(countdownPartsUntil(start));
    }

    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, [timeLabel]);

  const segments =
    parts?.phase === "started"
      ? null
      : [
          { value: parts?.days ?? 0, unit: unitLabel(parts?.days ?? 0, "day", "days") },
          { value: parts?.hours ?? 0, unit: unitLabel(parts?.hours ?? 0, "hr", "hrs") },
          { value: parts?.minutes ?? 0, unit: unitLabel(parts?.minutes ?? 0, "min", "mins") },
        ];

  return (
    <section className="panel countdown" aria-labelledby="countdown-heading">
      <h2 id="countdown-heading" className="eyebrow">
        Save the date
      </h2>
      {dateShort || time ? (
        <p className="countdown-when">
          {weekday ? <span className="weekday">{weekday}</span> : null}
          <span>
            {dateShort}
            {time ? ` · ${time}` : ""}
          </span>
        </p>
      ) : null}
      {parts ? (
        <div className="countdown-body" aria-live="polite">
          {segments ? (
            <div className="countdown-grid" aria-label={countdownAria(parts)}>
              {segments.map((segment) => (
                <div key={segment.unit} className="countdown-segment">
                  <p className="countdown-value">{segment.value}</p>
                  <p className="countdown-unit">{segment.unit}</p>
                </div>
              ))}
            </div>
          ) : (
            <>
              <p className="countdown-value is-today">Today</p>
              <p className="countdown-hint">is the day</p>
            </>
          )}
          {segments ? <p className="countdown-hint">until we celebrate</p> : null}
        </div>
      ) : (
        <p className="countdown-loading" aria-hidden="true">
          …
        </p>
      )}
      <a className="ghost-button calendar-button" href={calendarUrl} target="_blank" rel="noopener noreferrer">
        Add to your calendar
      </a>
    </section>
  );
}