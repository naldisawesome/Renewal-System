import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { featureOff } from "@/lib/featureFlags";
import { DURATIONS, TIMEZONES, normaliseHours, slugify } from "@/lib/booking";

const schema = z.object({
  slug: z.string().trim().min(3, "The link name needs at least 3 letters").max(40),
  active: z.boolean(),
  title: z.string().trim().min(2).max(80),
  intro: z.string().trim().max(1000).optional().nullable(),
  meetingDetails: z.string().trim().max(500).optional().nullable(),
  durationMins: z.number().int().refine((n) => DURATIONS.includes(n), "Choose 15, 30, 45 or 60 minutes"),
  bufferMins: z.number().int().min(0).max(60),
  minNoticeHours: z.number().int().min(0).max(168),
  maxDaysAhead: z.number().int().min(1).max(120),
  timezone: z.string().refine((t) => TIMEZONES.some((z) => z.value === t), "Choose a time zone from the list"),
  hours: z.array(z.object({ day: z.number().int().min(0).max(6), start: z.string(), end: z.string() })).max(7),
});

const RESERVED = new Set(["admin", "api", "book", "login", "settings", "new", "edit"]);

/** An adviser saves their own booking page (created the first time). */
export async function PUT(req: Request) {
  const off = await featureOff("bookings");
  if (off) return off;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADVISER") return NextResponse.json({ error: "Only advisers have booking pages." }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0]?.message || "Check the form and try again." }, { status: 400 });
  const d = parsed.data;
  const slug = slugify(d.slug);
  if (slug.length < 3 || RESERVED.has(slug)) return NextResponse.json({ error: "Choose a different link name." }, { status: 400 });
  const hours = normaliseHours(d.hours);
  if (d.active && hours.length === 0) return NextResponse.json({ error: "Add at least one day with hours, or turn the page off." }, { status: 400 });
  const taken = await prisma.bookingPage.findFirst({ where: { slug, NOT: { userId: session.user.id } }, select: { id: true } });
  if (taken) return NextResponse.json({ error: "Someone already uses that link name. Try another." }, { status: 409 });

  const data = { slug, active: d.active, title: d.title, intro: d.intro || null, meetingDetails: d.meetingDetails || null, durationMins: d.durationMins, bufferMins: d.bufferMins, minNoticeHours: d.minNoticeHours, maxDaysAhead: d.maxDaysAhead, timezone: d.timezone, hours };
  const page = await prisma.bookingPage.upsert({ where: { userId: session.user.id }, create: { userId: session.user.id, ...data }, update: data });
  return NextResponse.json({ ok: true, slug: page.slug });
}
