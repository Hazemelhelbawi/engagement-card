import type { RefObject } from "react";
import { eventConfig } from "@/config/event";
import { GardenArch, RoseRule, RoseSpray } from "@/components/invitation/Botanicals";
import { RsvpForm } from "@/components/invitation/RsvpForm";

type InvitationDocumentProps = {
  timeLabel: string;
  dateFull: string;
  dateShort: string;
  weekday: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
};

export function InvitationDocument({
  timeLabel,
  dateFull,
  dateShort,
  weekday,
  headingRef,
}: InvitationDocumentProps) {
  const time = timeLabel.trim();
  const comma = dateShort.lastIndexOf(",");
  const monthDay = comma > 0 ? dateShort.slice(0, comma) : dateShort;
  const year = comma > 0 ? dateShort.slice(comma + 1).trim() : "";

  return (
    <article className="invitation">
      <header className="hero">
        <GardenArch className="hero-arch" />
        <RoseSpray className="hero-spray hero-spray-left" />
        <RoseSpray className="hero-spray hero-spray-right" />
        <div className="pearl-mono" aria-hidden="true">
          <span>A</span>
          <i>&</i>
          <span>M</span>
        </div>
        <p className="eyebrow">{eventConfig.eventType}</p>
        <h1 ref={headingRef} tabIndex={-1}>
          <span>{eventConfig.couple.first}</span>
          <span className="ampersand">&</span>
          <span>{eventConfig.couple.second}</span>
        </h1>
        <RoseRule />
        <p className="plaque">
          <span>{weekday}</span>
          <span className="plaque-main">{monthDay}</span>
          {year ? <span>{year}</span> : null}
        </p>
        <p className="hero-venue">{eventConfig.venue}</p>
      </header>

      {eventConfig.invitationArtSrc ? (
        <figure className="invitation-art" aria-label="Invitation artwork">
          {/* eslint-disable-next-line @next/next/no-img-element -- artwork from public/ */}
          <img src={eventConfig.invitationArtSrc} alt={`${eventConfig.couple.first} and ${eventConfig.couple.second}`} />
        </figure>
      ) : null}

      <section className="panel message" aria-label="Invitation">
        {eventConfig.invitationMessage.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </section>

      <section className="panel details" aria-labelledby="celebration-heading">
        <h2 id="celebration-heading" className="eyebrow">
          The Celebration
        </h2>
        <dl>
          <div>
            <dt>Date</dt>
            <dd>
              <span className="weekday">{weekday}</span>
              {dateShort}
            </dd>
          </div>
          {time ? (
            <div>
              <dt>Time</dt>
              <dd>{time}</dd>
            </div>
          ) : null}
          <div>
            <dt>Venue</dt>
            <dd>{eventConfig.venue}</dd>
          </div>
        </dl>
      </section>

      <section className="panel location" aria-labelledby="place-heading">
        <h2 id="place-heading" className="eyebrow">
          The Place
        </h2>
        <p className="venue-name">{eventConfig.venue}</p>
        <a className="ghost-button" href={eventConfig.mapsUrl} target="_blank" rel="noopener noreferrer">
          Get Directions
        </a>
      </section>

      <section className="panel charge" aria-label="Minimum charge">
        <p className="charge-line">{eventConfig.minimumChargeLabel}</p>
      </section>

      <section className="panel rsvp" aria-labelledby="rsvp-heading">
        <h2 id="rsvp-heading">Kindly Reply</h2>
        <p className="rsvp-intro">Tell us you will be there. One reply confirms you, and one guest if you are bringing someone.</p>
        <RsvpForm dateFull={dateFull} />
      </section>

      <footer className="colophon">
        <RoseRule />
        <p>
          {eventConfig.couple.first} & {eventConfig.couple.second}
        </p>
        <p>
          {dateShort} · {eventConfig.venue}
        </p>
      </footer>
    </article>
  );
}
