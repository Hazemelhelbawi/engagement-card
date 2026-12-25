"use client";

import { useCallback, useEffect, useRef } from "react";
import { eventConfig } from "@/config/event";

type OpeningCoverProps = {
  opening: boolean;
  onOpen: () => void;
  onOpened: () => void;
};

export function OpeningCover({ opening, onOpen, onOpened }: OpeningCoverProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const openedRef = useRef(false);

  const finishOpen = useCallback(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    onOpened();
  }, [onOpened]);

  function playCoverVideo() {
    const video = videoRef.current;
    if (!video) {
      onOpen();
      return;
    }

    video.muted = true;
    const playAttempt = video.play();
    onOpen();
    if (playAttempt) {
      void playAttempt.catch(() => finishOpen());
    }
  }

  useEffect(() => {
    if (!opening) return;
    const video = videoRef.current;
    if (!video) {
      finishOpen();
      return;
    }
    if (video.paused) {
      void video.play().catch(() => finishOpen());
    }
  }, [opening, finishOpen]);

  return (
    <section
      className={`cover has-video${opening ? " is-opening" : ""}`}
      aria-label="Invitation cover"
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.detail > 1) event.preventDefault();
      }}
      onClick={() => {
        if (!opening) playCoverVideo();
      }}
    >
      <div className="stage">
        <video
          ref={videoRef}
          className="cover-video"
          src={eventConfig.coverVideoSrc}
          poster={eventConfig.coverPosterSrc}
          width={576}
          height={1024}
          playsInline
          muted
          preload="auto"
          controls={false}
          disablePictureInPicture
          onEnded={() => {
            if (opening) finishOpen();
          }}
          onError={() => {
            if (opening) finishOpen();
          }}
        >
          Your browser does not support the video tag.
        </video>

        <div className="cover-shade" aria-hidden="true" />

        <header className="cover-intro">
          <p className="cover-salutation">{eventConfig.coverMessage[0]}</p>
          <p className="cover-quote">
            <span className="cover-quote-lead">{eventConfig.coverMessage[1]}</span>
            <span className="cover-quote-accent">{eventConfig.coverMessage[2]}</span>
          </p>
          <p className="cover-names">
            <span>{eventConfig.couple.first}</span>
            <span className="cover-amp">&</span>
            <span>{eventConfig.couple.second}</span>
          </p>
        </header>

        <div className="cover-lower">
          <div className="cover-action">
            <button
              type="button"
              className="open-invitation"
              disabled={opening}
              onClick={(event) => {
                event.stopPropagation();
                if (!opening) playCoverVideo();
              }}
            >
              <span className="open-main">{opening ? "Opening" : "Open Invitation"}</span>
              <span className="open-sub">{opening ? "Lifting the Flap" : "Tap to Lift the Flap"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
