export type RsvpRecord = {
  id: string;
  primaryName: string;
  primaryInstagram: string;
  primaryInstagramUrl: string;
  guestName: string | null;
  guestInstagram: string | null;
  guestInstagramUrl: string | null;
  hasPlusOne: boolean;
  totalAttendees: number;
  submittedAt: string;
};

export type InstagramAccountRecord = {
  username: string;
  fullName: string;
  profileUrl: string;
  accountType: string;
  associatedPrimary: string | null;
  submissionId: string;
};

export type RsvpInput = {
  primaryName: string;
  primaryInstagram: string;
  hasPlusOne: boolean;
  guestName: string | null;
  guestInstagram: string | null;
};

export type GuestBook = {
  rsvps: RsvpRecord[];
  accounts: InstagramAccountRecord[];
};

export type GuestStats = {
  invitedAccounts: number;
  confirmedAttendees: number;
  bringingGuest: number;
  attendingAlone: number;
};
