const USERNAME_PATTERN = /^[a-z0-9._]{1,30}$/;

export function normalizeInstagram(input: unknown): string | null {
  if (typeof input !== "string") return null;

  const trimmed = input.trim().toLowerCase();
  if (!trimmed || /\s/.test(trimmed)) return null;

  const username = trimmed.replace(/^@+/, "");
  if (!USERNAME_PATTERN.test(username)) return null;
  if (username.startsWith(".") || username.endsWith(".")) return null;
  if (username.includes("..")) return null;

  return username;
}

export function formatHandle(username: string | null | undefined) {
  if (!username) return "—";
  return `@${username}`;
}
