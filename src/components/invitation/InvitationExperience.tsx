"use client";

import { useEffect, useRef, useState } from "react";
import { InvitationDocument } from "@/components/invitation/InvitationDocument";
import { InvitationMusicToggle, useInvitationMusic } from "@/components/invitation/InvitationMusic";
import { OpeningCover } from "@/components/invitation/OpeningCover";

type InvitationExperienceProps = {
  timeLabel: string;
  dateFull: string;
  dateShort: string;
  weekday: string;
};

export function InvitationExperience({ timeLabel, dateFull, dateShort, weekday }: InvitationExperienceProps) {
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { audioRef, startMusic, musicPlaying } = useInvitationMusic();

  useEffect(() => {
    if (phase !== "opening") return;
    const timer = window.setTimeout(() => setPhase("open"), 1780);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === "open") headingRef.current?.focus();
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

  return (
    <main className="invitation-frame">
      <InvitationMusicToggle showControl={phase === "open" && musicPlaying} audioRef={audioRef} />
      {phase === "open" ? (
        <InvitationDocument
          timeLabel={timeLabel}
          dateFull={dateFull}
          dateShort={dateShort}
          weekday={weekday}
          headingRef={headingRef}
        />
      ) : (
        <OpeningCover dateShort={dateShort} opening={phase === "opening"} onOpen={openInvitation} />
      )}
    </main>
  );
}
