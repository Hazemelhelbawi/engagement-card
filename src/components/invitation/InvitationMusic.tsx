"use client";

import { useCallback, useRef, useState, type RefObject } from "react";
import { eventConfig } from "@/config/event";

type InvitationMusicProps = {
  /** When true, show the floating mute control on the open invitation */
  showControl: boolean;
};

export function useInvitationMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startedRef = useRef(false);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const startMusic = useCallback(() => {
    if (!eventConfig.musicSrc || startedRef.current) return;
    startedRef.current = true;

    const audio = new Audio(eventConfig.musicSrc);
    audio.loop = true;
    audio.volume = eventConfig.musicVolume;
    audio.preload = "auto";
    audioRef.current = audio;
    void audio.play().then(() => setMusicPlaying(true)).catch(() => {
      startedRef.current = false;
    });
  }, []);

  return { audioRef, startMusic, musicPlaying };
}

export function InvitationMusicToggle({
  showControl,
  audioRef,
}: InvitationMusicProps & { audioRef: RefObject<HTMLAudioElement | null> }) {
  const [muted, setMuted] = useState(false);

  if (!showControl || !eventConfig.musicSrc) return null;

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    const next = !muted;
    audio.muted = next;
    setMuted(next);
    if (!next && audio.paused) void audio.play().catch(() => {});
  }

  return (
    <button type="button" className="music-toggle" onClick={toggle} aria-pressed={muted} aria-label={muted ? "Unmute music" : "Mute music"}>
      <span className="music-icon" aria-hidden="true">
        {muted ? "♪" : "♫"}
      </span>
      <span className="music-label">{muted ? "Music off" : "Music on"}</span>
    </button>
  );
}