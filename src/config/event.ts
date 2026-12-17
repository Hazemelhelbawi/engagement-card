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
   * URL-encoded path for spaces/brackets in the filename.
   */
  musicSrc:
    "/audio/Wedding%20Phone%20Verticle%20Invitation%20_%20VTPainting001%20%5BfdojwfQM5SI%5D.mp3",
  musicVolume: 0.38,
  /**
   * Bridgerton-style artwork shown when the flap opens and on the invitation.
   * Add the file to public/images/ (e.g. invitation-art.jpg) and set the path here.
   */
  /** Artwork in public/images/ — see public/images/README.md (set when the couple’s image is ready) */
  invitationArtSrc: "",
  /**
   * Leave this empty until a start time is confirmed.
   * An optional EVENT_TIME environment variable overrides it at runtime.
   */
  timeLabel: "",
  invitationMessage: [
    "Dearest Gentle Reader,",
    "It appears that a most extraordinary love story has found its happy beginning.",
  ],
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
