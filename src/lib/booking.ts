/** Client bookings: an adviser's weekly hours, free times worked out in their time zone, and signed policy links. */

export type DayHours = { day: number; start: string; end: string };
export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DEFAULT_HOURS: DayHours[] = [1, 2, 3, 4, 5].map((day) => ({ day, start: "09:00", end: "17:00" }));
export const DURATIONS = [15, 30, 45, 60];
export const TIMEZONES = [
  { value: "Pacific/Auckland", label: "New Zealand" },
  { value: "Asia/Manila", label: "Philippines" },
  { value: "Australia/Sydney", label: "Sydney" },
];

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Cleans saved hours: valid times only, start before end, one block per weekday, Sunday first. */
export function normaliseHours(raw: unknown): DayHours[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  return raw
    .filter((h: any) => h && Number.isInteger(h.day) && h.day >= 0 && h.day <= 6 && HHMM.test(h.start) && HHMM.test(h.end) && toMinutes(h.start) < toMinutes(h.end))
    .filter((h: any) => (seen.has(h.day) ? false : (seen.add(h.day), true)))
    .map((h: any) => ({ day: h.day, start: h.start, end: h.end }))
    .sort((a, b) => a.day - b.day);
}

/** Turns a link name into something safe for /book/<slug>. */
export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

// --- time zones without a library: find a zone's UTC offset at a moment with Intl ---
function offsetMinutes(tz: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(at)
    .reduce<Record<string, string>>((o, p) => ((o[p.type] = p.value), o), {});
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** The UTC moment for a wall-clock date and time in a zone (handles daylight saving). */
export function zonedTime(date: string, time: string, tz: string): Date {
  const guess = new Date(`${date}T${time}:00Z`);
  const first = new Date(guess.getTime() - offsetMinutes(tz, guess) * 60000);
  return new Date(guess.getTime() - offsetMinutes(tz, first) * 60000);
}

/** YYYY-MM-DD of a moment as seen in a zone. */
export function zonedDate(at: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

export type SlotSettings = { hours: DayHours[]; durationMins: number; bufferMins: number; minNoticeHours: number; maxDaysAhead: number; timezone: string };

/**
 * Free start times per day, as UTC ISO strings, for the next maxDaysAhead days in the adviser's zone.
 * A time is free if it starts after the minimum notice and doesn't overlap a booking (plus the buffer either side).
 */
export function freeSlots(s: SlotSettings, busy: { startsAt: Date; endsAt: Date }[], now = new Date()): { date: string; slots: string[] }[] {
  const out: { date: string; slots: string[] }[] = [];
  const earliest = now.getTime() + s.minNoticeHours * 3600000;
  const step = s.durationMins;
  const buffer = s.bufferMins * 60000;
  const today = zonedDate(now, s.timezone);
  for (let i = 0; i <= s.maxDaysAhead; i++) {
    const date = addDays(today, i);
    const block = s.hours.find((h) => h.day === weekday(date));
    if (!block) continue;
    const slots: string[] = [];
    for (let m = toMinutes(block.start); m + s.durationMins <= toMinutes(block.end); m += step) {
      const t = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      const start = zonedTime(date, t, s.timezone);
      const end = new Date(start.getTime() + s.durationMins * 60000);
      if (start.getTime() < earliest) continue;
      const clash = busy.some((b) => start.getTime() < b.endsAt.getTime() + buffer && end.getTime() > b.startsAt.getTime() - buffer);
      if (!clash) slots.push(start.toISOString());
    }
    if (slots.length) out.push({ date, slots });
  }
  return out;
}

/** A calendar invite (.ics) for one appointment. */
export function icsFor(a: { id: string; startsAt: Date; endsAt: Date; title: string; description?: string; location?: string; organiser?: { name: string; email: string } }) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Renewal System//Bookings//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${a.id}@renewal-system`,
    `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(a.startsAt)}`,
    `DTEND:${f(a.endsAt)}`,
    `SUMMARY:${esc(a.title)}`,
    a.description ? `DESCRIPTION:${esc(a.description)}` : null,
    a.location ? `LOCATION:${esc(a.location)}` : null,
    a.organiser ? `ORGANIZER;CN=${esc(a.organiser.name)}:mailto:${a.organiser.email}` : null,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}

/** The invitation placeholders, filled in for one policy. Kept simple until the team's own template arrives. */
export const INVITE_FIELDS = ["{clientName}", "{policyNumber}", "{insurer}", "{renewalDate}", "{bookingLink}", "{adviserName}"] as const;
export const DEFAULT_INVITE_SUBJECT = "Your policy {policyNumber} renews on {renewalDate}";
export const DEFAULT_INVITE_BODY = `Kia ora {clientName},

Your policy {policyNumber} with {insurer} is due for renewal on {renewalDate}.

I'd like to go through your cover with you before then to make sure it still suits your needs. You can choose a time that works for you here:

{bookingLink}

If you have any questions in the meantime, just reply to this email.

Ngā mihi,
{adviserName}`;

export function fillInvite(text: string, v: Record<string, string>) {
  return text.replace(/\{(clientName|policyNumber|insurer|renewalDate|bookingLink|adviserName)\}/g, (_, k) => v[k] ?? "");
}

