"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { eventConfig } from "@/config/event";

type OpeningCoverProps = {
  opening: boolean;
  onOpen: () => void;
  onRevealStart: () => void;
  onOpened: () => void;
};

export function OpeningCover({ opening, onOpen, onRevealStart, onOpened }: OpeningCoverProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const openedRef = useRef(false);
  const momentPhaseRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const [showMoment, setShowMoment] = useState(false);
  const [momentExiting, setMomentExiting] = useState(false);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const finishOpen = useCallback(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    clearTimers();
    onOpened();
  }, [clearTimers, onOpened]);

  const startMomentPhase = useCallback(() => {
    if (momentPhaseRef.current || openedRef.current) return;
    momentPhaseRef.current = true;

    const video = videoRef.current;
    if (video) {
      video.pause();
    }

    setMomentExiting(false);
    setShowMoment(true);

    const enterMs = eventConfig.coverPhotoEnterSec * 1000;
    const holdMs = eventConfig.coverCardDurationSec * 1000;
    const exitMs = eventConfig.coverCardExitSec * 1000;
    const exitAt = enterMs + holdMs;

    timersRef.current.push(
      window.setTimeout(() => {
        setMomentExiting(true);
        onRevealStart();
      }, exitAt),
    );
    timersRef.current.push(window.setTimeout(() => finishOpen(), exitAt + exitMs));
  }, [finishOpen, onRevealStart]);

  const syncPlayback = useCallback(
    (video: HTMLVideoElement, currentTime: number) => {
      if (momentPhaseRef.current) return;
      if (currentTime >= eventConfig.coverCardPauseSec) {
        startMomentPhase();
      }
    },
    [startMomentPhase],
  );

  function playCoverVideo() {
    const video = videoRef.current;
    if (!video) {
      onOpen();
      return;
    }

    clearTimers();
    momentPhaseRef.current = false;
    setShowMoment(false);
    setMomentExiting(false);

    video.muted = true;
    video.currentTime = 0;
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
    if (video.paused && !momentPhaseRef.current) {
      void video.play().catch(() => finishOpen());
    }
  }, [opening, finishOpen]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const coverMotionStyle = {
    "--cover-moment-enter": `${eventConfig.coverPhotoEnterSec}s`,
    "--cover-moment-exit": `${eventConfig.coverCardExitSec}s`,
  } as CSSProperties;

  return (
    <section
      style={coverMotionStyle}
      className={[
        "cover has-video",
        opening ? "is-opening" : "",
        showMoment ? "is-moment-phase" : "",
        momentExiting ? "is-moment-exiting" : "",
      ]
        .filter(Boolean)
        .join(" ")}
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
          width={720}
          height={1280}
          playsInline
          muted
          preload="auto"
          controls={false}
          disablePictureInPicture
          onLoadedData={(event) => {
            const video = event.currentTarget;
            if (!opening && video.currentTime === 0) video.pause();
          }}
          onTimeUpdate={(event) => {
            if (!opening || momentPhaseRef.current) return;
            syncPlayback(event.currentTarget, event.currentTarget.currentTime);
          }}
          onEnded={() => {
            if (opening && !momentPhaseRef.current) startMomentPhase();
          }}
          onError={() => {
            if (opening) finishOpen();
          }}
        >
          Your browser does not support the video tag.
        </video>

        {showMoment ? (
          <div className={`cover-moment${momentExiting ? " is-exiting" : ""}`} aria-hidden="true">
            <div className="cover-moment-scrim" />
            <div className="cover-moment-card">
              <figure>
                <Image
                  src={eventConfig.coverCardSrc}
                  alt=""
                  width={720}
                  height={720}
                  className="cover-moment-art"
                  priority
                />
              </figure>
              <p className="cover-moment-caption">
                <span>{eventConfig.couple.first}</span>
                <span className="cover-moment-amp">&</span>
                <span>{eventConfig.couple.second}</span>
              </p>
            </div>
          </div>
        ) : null}

        <div className="cover-shade cover-shade--idle" aria-hidden="true" />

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