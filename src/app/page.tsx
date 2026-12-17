import { InvitationExperience } from "@/components/invitation/InvitationExperience";
import { formatEventDate } from "@/config/event";
import { resolveEventTime } from "@/config/server-event";

export default function HomePage() {
  const date = formatEventDate();

  return (
    <InvitationExperience
      timeLabel={resolveEventTime()}
      dateFull={date.full}
      dateShort={date.short}
      weekday={date.weekday}
    />
  );
}
