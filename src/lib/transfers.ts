import { prisma } from "@/lib/prisma";

/** Super Admins who should hear about a new request. */
export async function activeAdminIds(): Promise<string[]> {
  const admins = await prisma.user.findMany({ where: { role: "SUPER_ADMIN", status: "ACTIVE", deletedAt: null }, select: { id: true } });
  return admins.map((a) => a.id);
}

export const TRANSFER_REASON_MAX = 300;
