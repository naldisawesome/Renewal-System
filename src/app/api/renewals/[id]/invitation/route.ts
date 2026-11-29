import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { featureOff } from "@/lib/featureFlags";
import { logRenewalHistory } from "@/lib/history";

/** Records that the adviser opened a renewal invitation in their email, so the team can see it in the history. */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const off = await featureOff("bookings");
  if (off) return off;
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const r = await prisma.renewal.findUnique({ where: { id: params.id }, select: { id: true, assignedAdviserId: true } });
  if (!r) return NextResponse.json({ error: "Renewal not found." }, { status: 404 });
  if (r.assignedAdviserId !== session.user.id) return NextResponse.json({ error: "Only the policy's adviser sends its invitation." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const to = typeof body?.to === "string" ? body.to.slice(0, 200) : "";
  await logRenewalHistory(r.id, session.user.id, `${session.user.name} prepared a renewal invitation with a booking link${to ? ` for ${to}` : ""}.`);
  return NextResponse.json({ ok: true });
}
