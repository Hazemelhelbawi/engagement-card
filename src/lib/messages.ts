export const rsvpErrorMessage: Record<string, string> = {
  duplicate_primary: "This Instagram account is already on the guest list.",
  duplicate_guest: "That guest's Instagram account is already on the list.",
  invalid_name: "Enter your full name (at least two characters).",
  invalid_instagram: "Paste a valid Instagram profile link (for example https://www.instagram.com/username).",
  guest_required: "Add your guest's Instagram profile link.",
  guest_same_as_primary: "Your guest needs a different Instagram account.",
  invalid_body: "Check the form and try again.",
  rate_limited: "Please wait a little while before trying again.",
  busy: "The guest list is busy. Please try again in a moment.",
  timeout: "That took too long. Please try again.",
  not_configured: "The guest list is not connected yet. Please tell the hosts.",
  unreachable: "We couldn't reach the guest list. Please try again in a moment.",
  sheet_headers_invalid: "The guest list spreadsheet needs to be checked by the hosts.",
  server_error: "We couldn't save your reply. Please try again.",
  forbidden: "This reply can only be sent from the invitation page.",
};

export const deskErrorMessage: Record<string, string> = {
  ...rsvpErrorMessage,
  forbidden: "Open the guest list from the host desk and try again.",
  not_configured: "The guest list is not connected yet. Check the Apps Script connection.",
  unreachable: "We couldn't reach the guest list. Please try again in a moment.",
  server_error: "We couldn't read the guest list. Please try again.",
};

export function messageFor(code: string | undefined, fallback: string) {
  if (!code) return fallback;
  return rsvpErrorMessage[code] ?? fallback;
}

export function deskMessageFor(code: string | undefined, fallback: string) {
  if (!code) return fallback;
  return deskErrorMessage[code] ?? fallback;
}
