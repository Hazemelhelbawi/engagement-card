const USERNAME_PATTERN = /^[a-z0-9._]{1,30}$/;
const BLOCKED_PATH_SEGMENTS = new Set([
  "p",
  "reel",
  "reels",
  "stories",
  "explore",
  "tv",
  "accounts",
  "direct",
  "about",
]);

function normalizeUsernameSegment(username: string): string | null {
  const value = username.toLowerCase();
  if (!USERNAME_PATTERN.test(value)) return null;
  if (value.startsWith(".") || value.endsWith(".")) return null;
  if (value.includes("..")) return null;
  return value;
}

export function instagramProfileUrl(username: string | null | undefined) {
  if (!username) return "";
  return `https://www.instagram.com/${username}/`;
}

export function parseInstagramProfile(
  input: unknown,
): { username: string; profileUrl: string } | null {
  if (typeof input !== "string") return null;

  let trimmed = input.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed) || trimmed.includes("instagram.com")) {
    if (!/^https?:\/\//i.test(trimmed)) {
      trimmed = `https://${trimmed.replace(/^\/+/, "")}`;
    }

    let url: URL;
    try {
      url = new URL(trimmed);
    } catch {
      return null;
    }

    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    if (host !== "instagram.com" && host !== "m.instagram.com") return null;

    const segment = url.pathname.split("/").filter(Boolean)[0];
    if (!segment || BLOCKED_PATH_SEGMENTS.has(segment.toLowerCase())) return null;

    const username = normalizeUsernameSegment(segment);
    if (!username) return null;

    return { username, profileUrl: instagramProfileUrl(username) };
  }

  if (/\s/.test(trimmed)) return null;
  const username = normalizeUsernameSegment(trimmed.replace(/^@+/, ""));
  if (!username) return null;

  return { username, profileUrl: instagramProfileUrl(username) };
}

/** Extracts the canonical username; accepts profile URLs, @handles, or plain usernames. */
export function normalizeInstagram(input: unknown): string | null {
  return parseInstagramProfile(input)?.username ?? null;
}

export function formatHandle(username: string | null | undefined) {
  if (!username) return "—";
  return `@${username}`;
}

export function formatDisplayName(name: string | null | undefined) {
  const trimmed = typeof name === "string" ? name.trim() : "";
  return trimmed || "—";
}