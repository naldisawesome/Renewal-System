/*
 * Sales teams (added 2026-12-03). Advisers are put in Domestic, Commercial or both from the Users page; a Manager
 * looks after one or both teams and sees those teams' advisers, policies and forecast, view only.
 * Client-safe: no Prisma import, so the Users page dialog can use the labels too.
 */

export const TEAMS = ["DOMESTIC", "COMMERCIAL"] as const;
export type TeamKey = (typeof TEAMS)[number];

export const TEAM_LABELS: Record<TeamKey, string> = { DOMESTIC: "Domestic", COMMERCIAL: "Commercial" };

export function isTeam(v: unknown): v is TeamKey {
  return typeof v === "string" && (TEAMS as readonly string[]).includes(v);
}

/** Keeps only real team names, once each, in the usual order. */
export function cleanTeams(list: unknown): TeamKey[] {
  if (!Array.isArray(list)) return [];
  return TEAMS.filter((t) => list.includes(t));
}

/** Which of a manager's teams to show: the one asked for if they manage it, otherwise their first. */
export function pickTeam(manages: readonly string[], asked: string | undefined): TeamKey | null {
  const mine = cleanTeams(manages as string[]);
  if (isTeam(asked) && mine.includes(asked)) return asked;
  return mine[0] ?? null;
}

/** May this manager see this adviser's policies? True when they share at least one team. */
export function managesAdviser(manages: readonly string[], adviserTeams: readonly string[]): boolean {
  return manages.some((t) => adviserTeams.includes(t));
}

export function teamList(teams: readonly string[]): string {
  const names = cleanTeams(teams as string[]).map((t) => TEAM_LABELS[t]);
  return names.length ? names.join(" and ") : "No team";
}
