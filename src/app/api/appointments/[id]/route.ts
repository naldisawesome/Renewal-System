import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { featureOff } from "@/lib/featureFlags";
import { logRenewalHistory } from "@/lib/history";

const schema = z.object({ status: z.enum(["CANCELLED", "COMPLETED", "NO_SHOW", "BOOKED"]) });
const WORDS: Record<string, string> = { CANCELLED: "cancelled", COMPLETED: "marked as done", NO_SHOW: "marked as no-show", BOOKED: "put back as booked" };

/** The adviser (or a Super Admin) cancels an appointment or records how it went. */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const off = await featureOff("bookings");
  if (off) return off;
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const appt = await prisma.appointment.findUnique({ where: { id: params.id } });
  if (!appt) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  if (appt.adviserId !== session.user.id && session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose what happened." }, { status: 400 });
  const status = parsed.data.status;

  await prisma.appointment.update({
    where: { id: appt.id },
    data: { status, ...(status === "CANCELLED" ? { cancelledAt: new Date(), cancelledBy: session.user.name } : { cancelledAt: null, cancelledBy: null }) },
  });
  if (appt.renewalId) {
    const when = appt.startsAt.toLocaleString("en-NZ", { timeZone: "Pacific/Auckland", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    await logRenewalHistory(appt.renewalId, session.user.id, `${session.user.name} ${WORDS[status]} the appointment with ${appt.clientName} on ${when}.`);
  }
  return NextResponse.json({ ok: true });
}
