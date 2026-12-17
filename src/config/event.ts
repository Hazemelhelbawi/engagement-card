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
  /** Background music (guest tap opens invitation first). File: public/audio/invitation.mp3 */
  musicSrc: "/audio/invitation.mp3",
  musicVolume: 0.38,
  /**
   * Leave this empty until a start time is confirmed.
   * An optional EVENT_TIME environment variable overrides it at runtime.
   */
  timeLabel: "",
  invitationMessage: [
    "Together with our families, we would love to celebrate this special moment with you.",
    "Join us for an evening filled with love, joy, and unforgettable memories.",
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
