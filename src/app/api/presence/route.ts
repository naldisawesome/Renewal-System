import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Heartbeat from an open system tab, once a minute. Always updates "last seen"; updates "last active" only when the
 * person clicked, typed or scrolled since the previous heartbeat. Written with plain SQL so it doesn't change the
 * user's "updated" time.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const active = body?.active === true;
  if (active) {
    await prisma.$executeRaw`UPDATE "User" SET "lastSeenAt" = NOW(), "lastActiveAt" = NOW() WHERE "id" = ${session.user.id}`;
  } else {
    await prisma.$executeRaw`UPDATE "User" SET "lastSeenAt" = NOW() WHERE "id" = ${session.user.id}`;
  }
  return NextResponse.json({ ok: true });
}
