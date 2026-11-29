import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { icsFor } from "@/lib/booking";
import { icsKeyOk } from "@/lib/bookingTokens";

/** Calendar file for an appointment: for the adviser (signed in) or the client (with the key from their confirmation). */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const key = new URL(req.url).searchParams.get("k");
  const appt = await prisma.appointment.findUnique({
    where: { id: params.id },
    include: { adviser: { select: { name: true, email: true, bookingPage: { select: { title: true, meetingDetails: true } } } }, renewal: { select: { policyNumber: true } } },
  });
  if (!appt) return NextResponse.json({ error: "Not found." }, { status: 404 });
  let staff = false;
  if (!icsKeyOk(appt.id, key)) {
    const session = await getServerSession(authOptions);
    staff = !!session && (session.user.id === appt.adviserId || session.user.role === "SUPER_ADMIN");
    if (!staff) return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const title = appt.adviser.bookingPage?.title || "Renewal review";
  const ics = icsFor({
    id: appt.id,
    startsAt: appt.startsAt,
    endsAt: appt.endsAt,
    title: staff ? `${title}: ${appt.clientName}${appt.renewal ? ` (${appt.renewal.policyNumber})` : ""}` : `${title} with ${appt.adviser.name}`,
    description: [appt.adviser.bookingPage?.meetingDetails, staff && appt.clientPhone ? `Phone: ${appt.clientPhone}` : null, staff && appt.notes ? `Notes: ${appt.notes}` : null].filter(Boolean).join("\n"),
    location: appt.adviser.bookingPage?.meetingDetails?.split("\n")[0],
    organiser: { name: appt.adviser.name, email: appt.adviser.email },
  });
  return new NextResponse(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="appointment.ics"`, "Cache-Control": "no-store" } });
}
