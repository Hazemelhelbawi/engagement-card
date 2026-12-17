export type RsvpRecord = {
  id: string;
  primaryInstagram: string;
  guestInstagram: string | null;
  hasPlusOne: boolean;
  totalAttendees: number;
  submittedAt: string;
};

export type InstagramAccountRecord = {
  username: string;
  accountType: string;
  associatedPrimary: string | null;
  submissionId: string;
};

export type RsvpInput = {
  primaryInstagram: string;
  hasPlusOne: boolean;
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
