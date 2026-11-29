import { prisma } from "@/lib/prisma";
import { freeSlots, normaliseHours, type SlotSettings } from "@/lib/booking";

/** Server-side booking helpers shared by the public page and its API. */

export function settingsOf(page: { hours: unknown; durationMins: number; bufferMins: number; minNoticeHours: number; maxDaysAhead: number; timezone: string }): SlotSettings {
  return { hours: normaliseHours(page.hours), durationMins: page.durationMins, bufferMins: page.bufferMins, minNoticeHours: page.minNoticeHours, maxDaysAhead: page.maxDaysAhead, timezone: page.timezone };
}

/** The adviser's free times right now (their existing bookings removed). */
export async function freeTimesFor(page: { userId: string } & Parameters<typeof settingsOf>[0], now = new Date()) {
  const s = settingsOf(page);
  const busy = await prisma.appointment.findMany({
    where: { adviserId: page.userId, status: "BOOKED", endsAt: { gt: now }, startsAt: { lt: new Date(now.getTime() + (s.maxDaysAhead + 2) * 86400000) } },
    select: { startsAt: true, endsAt: true },
  });
  return freeSlots(s, busy, now);
}

/** An active booking page with its adviser, or null (also null if the adviser can no longer take renewals). */
export async function activePage(slug: string) {
  const page = await prisma.bookingPage.findUnique({ where: { slug }, include: { user: { select: { id: true, name: true, email: true, status: true, deletedAt: true, role: true } } } });
  if (!page || !page.active || page.user.status !== "ACTIVE" || page.user.deletedAt) return null;
  return page;
}

export function appUrl(req?: Request) {
  const env = (process.env.NEXTAUTH_URL || "").replace(/\/+$/, "");
  if (env) return env;
  return req ? new URL(req.url).origin : "";
}
