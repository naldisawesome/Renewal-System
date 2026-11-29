import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { featureOff } from "@/lib/featureFlags";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { icsKey, readRenewalToken } from "@/lib/bookingTokens";
import { activePage, freeTimesFor } from "@/lib/bookingServer";
import { logRenewalHistory } from "@/lib/history";

/** Public: a client books a time on an adviser's booking page. No sign-in. */

const schema = z.object({
  start: z.string().datetime(),
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address").max(200),
  phone: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(1000).optional(),
  r: z.string().max(200).optional(),
  website: z.string().max(0).optional(), // left empty by people; filled by bots
});

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const off = await featureOff("bookings");
  if (off) return off;
  const page = await activePage(params.slug);
  if (!page) return NextResponse.json({ error: "This booking page isn't available." }, { status: 404 });
  return NextResponse.json({ days: await freeTimesFor(page) });
}

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const off = await featureOff("bookings");
  if (off) return off;
  const ip = getClientIp(req.headers);
  const limit = await checkRateLimit(`book:${ip}`, 8, 60 * 60 * 1000);
  if (!limit.allowed) return NextResponse.json({ error: "Too many bookings from here. Please try again later or contact your adviser." }, { status: 429 });

  const page = await activePage(params.slug);
  if (!page) return NextResponse.json({ error: "This booking page isn't available." }, { status: 404 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return NextResponse.json({ error: first?.path[0] === "website" ? "Something went wrong. Please try again." : first?.message || "Check the form and try again." }, { status: 400 });
  }
  const d = parsed.data;

  // The time must be one we'd offer right now (hours, notice, not already taken).
  const days = await freeTimesFor(page);
  if (!days.some((day) => day.slots.includes(new Date(d.start).toISOString()))) {
    return NextResponse.json({ error: "Sorry, that time was just taken. Please pick another.", days }, { status: 409 });
  }

  // A policy link only counts for a renewal this adviser still looks after.
  let renewalId: string | null = null;
  const fromLink = readRenewalToken(d.r);
  if (fromLink) {
    const r = await prisma.renewal.findUnique({ where: { id: fromLink }, select: { id: true, assignedAdviserId: true } });
    if (r && r.assignedAdviserId === page.userId) renewalId = r.id;
  }

  const startsAt = new Date(d.start);
  const endsAt = new Date(startsAt.getTime() + page.durationMins * 60000);
  const appt = await prisma.$transaction(async (tx) => {
    // Re-check inside the transaction so two people can't take the same time.
    const clash = await tx.appointment.findFirst({ where: { adviserId: page.userId, status: "BOOKED", startsAt: { lt: endsAt }, endsAt: { gt: startsAt } }, select: { id: true } });
    if (clash) return null;
    return tx.appointment.create({
      data: { adviserId: page.userId, renewalId, clientName: d.name, clientEmail: d.email, clientPhone: d.phone || null, notes: d.notes || null, startsAt, endsAt },
    });
  });
  if (!appt) return NextResponse.json({ error: "Sorry, that time was just taken. Please pick another.", days: await freeTimesFor(page) }, { status: 409 });

  const when = startsAt.toLocaleString("en-NZ", { timeZone: page.timezone, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const policy = renewalId ? await prisma.renewal.findUnique({ where: { id: renewalId }, select: { clientName: true, policyNumber: true } }) : null;
  // Notifications belong to a renewal, so only policy-link bookings ping the adviser; all bookings show on their Bookings page.
  if (renewalId) {
    await prisma.notification.create({
      data: { userId: page.userId, renewalId, message: `${d.name} booked ${when}${policy ? ` about ${policy.policyNumber}` : ""}.` },
    });
  }
  if (renewalId) await logRenewalHistory(renewalId, null, `${d.name} booked a ${page.durationMins}-minute appointment for ${when}.`);

  return NextResponse.json({ ok: true, id: appt.id, startsAt: appt.startsAt, endsAt: appt.endsAt, ics: `/api/appointments/${appt.id}/ics?k=${icsKey(appt.id)}` });
}
