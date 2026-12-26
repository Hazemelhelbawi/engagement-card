"use client";

import { useEffect, useRef, useState } from "react";
import { InvitationDocument } from "@/components/invitation/InvitationDocument";
import { InvitationMusicToggle, useInvitationMusic } from "@/components/invitation/InvitationMusic";
import { OpeningCover } from "@/components/invitation/OpeningCover";
import { eventConfig } from "@/config/event";

type InvitationExperienceProps = {
  timeLabel: string;
  dateFull: string;
  dateShort: string;
  weekday: string;
};

const OPENING_FALLBACK_MS =
  Math.ceil(
    (eventConfig.coverCardPauseSec +
      eventConfig.coverPhotoEnterSec +
      eventConfig.coverCardDurationSec +
      eventConfig.coverCardExitSec) *
      1000,
  ) + 2500;

export function InvitationExperience({ timeLabel, dateFull, dateShort, weekday }: InvitationExperienceProps) {
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const [coverFading, setCoverFading] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { audioRef, startMusic, musicPlaying } = useInvitationMusic();

  useEffect(() => {
    if (phase !== "opening") return;
    const timer = window.setTimeout(() => setPhase("open"), OPENING_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "open") return;
    const frame = window.requestAnimationFrame(() => headingRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [phase]);

  function openInvitation() {
    if (phase !== "closed") return;
    startMusic();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("open");
      return;
    }
    setPhase("opening");
  }

  function beginInvitationReveal() {
    setCoverFading(true);
    setPhase("open");
  }

  function finishOpening() {
    setCoverFading(false);
  }

  const showDocument = phase !== "closed";
  const showCover = phase !== "open" || coverFading;

  return (
    <main className={`invitation-frame${showDocument ? " has-document" : ""}`}>
      <InvitationMusicToggle showControl={phase === "open" && musicPlaying} audioRef={audioRef} />
      {showDocument ? (
        <div
          className={`invitation-reveal${phase === "opening" ? " is-revealing" : ""}${phase === "open" ? " is-visible" : ""}`}
        >
          <InvitationDocument
            timeLabel={timeLabel}
            dateFull={dateFull}
            dateShort={dateShort}
            weekday={weekday}
            headingRef={headingRef}
          />
        </div>
      ) : null}
      {showCover ? (
        <OpeningCover
          opening={phase === "opening"}
          onOpen={openInvitation}
          onRevealStart={beginInvitationReveal}
          onOpened={finishOpening}
        />
      ) : null}
    </main>
  );
}