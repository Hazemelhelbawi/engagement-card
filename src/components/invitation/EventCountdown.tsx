"use client";

import { useEffect, useMemo, useState } from "react";
import { eventConfig } from "@/config/event";
import {
  buildGoogleCalendarUrl,
  calendarDaysUntil,
  countdownCopy,
  defaultCalendarTitle,
  getEventStart,
} from "@/lib/calendar";

type EventCountdownProps = {
  timeLabel: string;
  dateFull: string;
};

export function EventCountdown({ timeLabel, dateFull }: EventCountdownProps) {
  const [days, setDays] = useState<number | null>(null);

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
    const start = getEventStart(eventConfig.dateIso, timeLabel);

    function tick() {
      setDays(calendarDaysUntil(start));
    }

    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, [timeLabel]);

  const copy = days === null ? null : countdownCopy(days);

  return (
    <section className="panel countdown" aria-labelledby="countdown-heading">
      <h2 id="countdown-heading" className="eyebrow">
        Save the date
      </h2>
      {copy ? (
        <div className="countdown-body" aria-live="polite">
          <p className={`countdown-value${copy.unit === "" ? " is-today" : ""}`}>{copy.value}</p>
          {copy.unit ? <p className="countdown-unit">{copy.unit}</p> : null}
          <p className="countdown-hint">{copy.hint}</p>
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