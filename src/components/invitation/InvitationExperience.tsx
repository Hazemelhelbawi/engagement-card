"use client";

import { useEffect, useRef, useState } from "react";
import { OpeningCover } from "@/components/invitation/OpeningCover";
import { InvitationDocument } from "@/components/invitation/InvitationDocument";

type InvitationExperienceProps = {
  timeLabel: string;
  dateFull: string;
  dateShort: string;
  weekday: string;
};

export function InvitationExperience({ timeLabel, dateFull, dateShort, weekday }: InvitationExperienceProps) {
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const headingRef = useRef<HTMLHeadingElement>(null);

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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("open");
      return;
    }
    setPhase("opening");
  }

  return (
    <main className="invitation-frame">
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
