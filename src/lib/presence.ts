/** Who's online. The system sends a heartbeat every minute while it's open (see PresenceBeat). */

export const HEARTBEAT_MS = 60_000;
/** No heartbeat for this long means the system was closed (or the computer slept): offline. */
export const SEEN_WINDOW_MS = 3 * 60_000;
/** Open but no click, key press or scroll for this long: idle. */
export const IDLE_AFTER_MS = 15 * 60_000;

export type Presence = { state: "online" | "idle" | "offline"; label: string; detail: string };

function ago(ms: number) {
  const m = Math.floor(ms / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
function span(ms: number) {
  const m = Math.floor(ms / 60_000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function presenceOf(lastSeenAt: Date | string | null | undefined, lastActiveAt: Date | string | null | undefined, now = new Date()): Presence {
  const seen = lastSeenAt ? new Date(lastSeenAt).getTime() : 0;
  const active = lastActiveAt ? new Date(lastActiveAt).getTime() : 0;
  const t = now.getTime();
  if (!seen) return { state: "offline", label: "Offline", detail: "Not seen yet" };
  if (t - seen > SEEN_WINDOW_MS) return { state: "offline", label: "Offline", detail: `Last seen ${ago(t - Math.max(seen, active))}` };
  if (!active || t - active > IDLE_AFTER_MS) return { state: "idle", label: "Idle", detail: active ? `Idle for ${span(t - active)}` : "Idle" };
  return { state: "online", label: "Online", detail: "Using the system now" };
}
