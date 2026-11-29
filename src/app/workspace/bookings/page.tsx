import { redirect } from "next/navigation";
import { requireSession } from "@/lib/guards";
import { requireFeature } from "@/lib/featureFlags";
import { prisma } from "@/lib/prisma";
import { DEFAULT_HOURS, normaliseHours, slugify } from "@/lib/booking";
import { appUrl } from "@/lib/bookingServer";
import BookingSettings from "./BookingSettings";
import AppointmentList from "./AppointmentList";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  await requireFeature("bookings");
  const session = await requireSession();
  if (session.user.role !== "ADVISER") redirect("/workspace");

  const now = new Date();
  const [page, upcoming, recent] = await Promise.all([
    prisma.bookingPage.findUnique({ where: { userId: session.user.id } }),
    prisma.appointment.findMany({
      where: { adviserId: session.user.id, status: "BOOKED", endsAt: { gte: now } },
      orderBy: { startsAt: "asc" },
      take: 100,
      include: { renewal: { select: { id: true, clientName: true, policyNumber: true } } },
    }),
    prisma.appointment.findMany({
      where: { adviserId: session.user.id, OR: [{ status: { not: "BOOKED" } }, { endsAt: { lt: now } }] },
      orderBy: { startsAt: "desc" },
      take: 20,
      include: { renewal: { select: { id: true, clientName: true, policyNumber: true } } },
    }),
  ]);
  const tz = page?.timezone ?? "Pacific/Auckland";
  const row = (a: (typeof upcoming)[number]) => ({
    id: a.id,
    clientName: a.clientName,
    clientEmail: a.clientEmail,
    clientPhone: a.clientPhone,
    notes: a.notes,
    startsAt: a.startsAt.toISOString(),
    endsAt: a.endsAt.toISOString(),
    status: a.endsAt < now && a.status === "BOOKED" ? "PAST" : a.status,
    renewal: a.renewal,
  });

  return (
    <main className="page" style={{ maxWidth: 1080 }}>
      <header className="page-head">
        <div>
          <h1 className="page-title">Bookings</h1>
          <p className="page-sub">Clients book renewal reviews with you from your booking link. Times are shown in {tz === "Pacific/Auckland" ? "New Zealand" : tz} time.</p>
        </div>
      </header>

      <AppointmentList upcoming={upcoming.map(row)} recent={recent.map(row)} timezone={tz} hasPage={!!page} />

      <BookingSettings
        baseUrl={appUrl()}
        initial={{
          exists: !!page,
          slug: page?.slug ?? slugify(session.user.name || "adviser"),
          active: page?.active ?? true,
          title: page?.title ?? "Renewal review",
          intro: page?.intro ?? "",
          meetingDetails: page?.meetingDetails ?? "",
          durationMins: page?.durationMins ?? 30,
          bufferMins: page?.bufferMins ?? 0,
          minNoticeHours: page?.minNoticeHours ?? 24,
          maxDaysAhead: page?.maxDaysAhead ?? 30,
          timezone: tz,
          hours: page ? normaliseHours(page.hours) : DEFAULT_HOURS,
        }}
      />
    </main>
  );
}
