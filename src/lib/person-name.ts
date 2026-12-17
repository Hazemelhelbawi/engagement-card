export function normalizePersonName(input: unknown): string | null {
  if (typeof input !== "string") return null;

  const trimmed = input.trim().replace(/\s+/g, " ");
  if (trimmed.length < 2 || trimmed.length > 80) return null;
  if (/[\x00-\x1f]/.test(trimmed)) return null;

  return trimmed;
}