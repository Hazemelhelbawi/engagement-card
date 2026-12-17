const ALLOWED_SCRIPT_HOSTS = new Set(["script.google.com", "script.googleusercontent.com"]);

let sheetsConfigLogged = false;
let adminConfigLogged = false;

function nonEmpty(name: string, value: string | undefined) {
  const trimmed = value?.trim();
  if (!trimmed) {
    console.error(`[env] Missing required variable: ${name}`);
    return null;
  }
  return trimmed;
}

export type AppsScriptEnv = {
  url: string;
  secret: string;
};

export type AdminEnv = {
  password: string;
  sessionSecret: string;
};

export function getAppsScriptEnv(): AppsScriptEnv | null {
  const url = nonEmpty("APPS_SCRIPT_URL", process.env.APPS_SCRIPT_URL);
  const secret = nonEmpty("APPS_SCRIPT_SECRET", process.env.APPS_SCRIPT_SECRET);
  if (!url || !secret) {
    if (!sheetsConfigLogged) {
      sheetsConfigLogged = true;
      console.error(
        "[env] RSVP / guest list APIs need APPS_SCRIPT_URL and APPS_SCRIPT_SECRET (must match Apps Script SHARED_SECRET).",
      );
    }
    return null;
  }

  try {
    const endpoint = new URL(url);
    if (endpoint.protocol !== "https:" || !ALLOWED_SCRIPT_HOSTS.has(endpoint.hostname)) {
      console.error("[env] APPS_SCRIPT_URL must be an https://script.google.com/.../exec deployment URL.");
      return null;
    }
  } catch {
    console.error("[env] APPS_SCRIPT_URL is not a valid URL.");
    return null;
  }

  return { url, secret };
}

export function getAdminEnv(): AdminEnv | null {
  const password = nonEmpty("ADMIN_PASSWORD", process.env.ADMIN_PASSWORD);
  const sessionSecret = nonEmpty("SESSION_SECRET", process.env.SESSION_SECRET);
  if (!password || !sessionSecret) {
    if (!adminConfigLogged) {
      adminConfigLogged = true;
      console.error("[env] Admin login needs ADMIN_PASSWORD and SESSION_SECRET.");
    }
    return null;
  }

  if (sessionSecret.length < 32) {
    if (!adminConfigLogged) {
      adminConfigLogged = true;
      console.error("[env] SESSION_SECRET must be at least 32 characters.");
    }
    return null;
  }

  return { password, sessionSecret };
}

export function getOptionalEventTime() {
  return process.env.EVENT_TIME?.trim() || "";
}