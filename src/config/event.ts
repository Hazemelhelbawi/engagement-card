export const eventConfig = {
  couple: {
    first: "Ahmed",
    second: "Manel",
  },
  eventType: "Engagement Celebration",
  occasion: "Engagement Party",
  arabicLabel: "خطوبة",
  dateIso: "2027-02-04",
  venue: "Pipe & Vibe",
  mapsUrl: "https://maps.app.goo.gl/zQ55TxpuFWjhrrFR6?g_st=ic",
  minimumChargeLabel: "Minimum Charge: 700 EGP per person",
  /**
   * Looping track after Open Invitation. File in public/audio/.
   * URL-encoded path for spaces in the filename.
   */
  musicSrc:
    "/audio/Duomo%20Wildest%20Dreams%20Taylor%20Swift%20Cover%20Official%20Music%20from%20Netflix%20s%20Bridgerton%20Soundtrack.mp3",
  musicVolume: 0.34,
  /** Couple photo shown when the flap opens and on the invitation. */
  invitationArtSrc: "/images/main.jpeg",
  /** Opening cover video. Plays when a guest taps anywhere on the cover. */
  coverVideoSrc: "/video/cover2.mp4?v=9",
  /** Couple photo in the framed “moment” after the envelope opens. */
  coverCardSrc: "/images/cover.jpeg",
  /** Pause video when the envelope is open. */
  coverCardPauseSec: 7.4,
  /** Framed photo card rises into view. */
  coverPhotoEnterSec: 1.15,
  /** Pause on the photo before the full invitation. */
  coverCardDurationSec: 3.4,
  /** Handoff into the invitation document. */
  coverCardExitSec: 0.8,
  /** Lady Whistledown mark shown at the top of the opened invitation. */
  societyPapersSrc: "/images/lady_whistl.png",
  /**
   * Display and calendar time for the celebration.
   * An optional EVENT_TIME environment variable overrides it at runtime.
   */
  timeLabel: "8:30 PM",
  coverMessage: [
    "Dearest Gentle Reader,",
    "It appears that a most extraordinary love story",
    "has found its happy beginning.",
  ],
  announcement: {
    lead: "It is with the greatest pleasure that we announce the engagement of",
    body: [
      "Two hearts, one beautiful story, and a love destined to be written in the stars.",
      "You are cordially invited to celebrate the beginning of their happily ever after.",
    ],
  },
  closing: {
    line: "a love story worthy of the season is about to unfold...",
    signoff: "Yours Truly",
    name: "Lady Whistledown",
  },
} as const;

export function formatEventDate(iso = eventConfig.dateIso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    throw new Error("Invalid event date");
  }

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const full = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  const weekday = full.split(",")[0] ?? "";
  const short = full.slice(weekday.length + 2);

  return { full, short, weekday };
}
