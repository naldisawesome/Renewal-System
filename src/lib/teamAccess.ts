import { prisma } from "@/lib/prisma";
import { cleanTeams } from "@/lib/teams";

/**
 * The advisers a Manager may look at: anyone in a team they manage. Used by the policy page so a manager can open
 * (view only) their team's policies from My team.
 */
export async function managedAdviserIds(managerId: string): Promise<Set<string>> {
  const me = await prisma.user.findUnique({ where: { id: managerId }, select: { role: true, managesTeams: true } });
  const manages = me?.role === "MANAGER" ? cleanTeams(me.managesTeams) : [];
  if (!manages.length) return new Set();
  const people = await prisma.user.findMany({ where: { role: "ADVISER", deletedAt: null, teams: { hasSome: manages } }, select: { id: true } });
  return new Set(people.map((p) => p.id));
}
