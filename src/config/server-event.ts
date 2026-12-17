import { eventConfig } from "@/config/event";

export function resolveEventTime() {
  const fromEnv = process.env.EVENT_TIME?.trim();
  return fromEnv || eventConfig.timeLabel;
}
