function requestHost(request: Request) {
  const hostHeader = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return hostHeader?.split(",")[0]?.trim() || null;
}

function hostFromUrl(value: string | null) {
  if (!value) return null;
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
}

export function isSameOrigin(request: Request) {
  const host = requestHost(request);
  if (!host) return false;

  const originHost = hostFromUrl(request.headers.get("origin"));
  if (originHost) return originHost === host;

  // Browsers omit Origin on same-origin GET/HEAD fetches. Fall back to
  // Fetch Metadata, then Referer, so the host desk can read the guest list.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "same-origin") return true;
  if (fetchSite === "cross-site" || fetchSite === "same-site" || fetchSite === "none") return false;

  const refererHost = hostFromUrl(request.headers.get("referer"));
  return refererHost === host;
}

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 80);
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 80);
  return "unknown";
}
