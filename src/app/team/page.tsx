import { Prisma } from "@prisma/client";
import { requireManager } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { dashboardRange, isMonthKey } from "@/lib/dates";
import { getMonthBreakdown } from "@/lib/monthBreakdown";
import { getForecastByStatus, getForecastSummary } from "@/lib/forecast";
import { OPEN_STATUSES } from "@/lib/statusFlow";
import { TEAM_LABELS, cleanTeams, pickTeam } from "@/lib/teams";
import DashboardFilters from "@/components/DashboardFilters";
import TeamSwitch from "@/components/insights/TeamSwitch";
import { OneAdviser, TeamTable } from "@/components/insights/AdviserViews";

export const dynamic = "force-dynamic";

const BASE = "/team";
const money = (v: number) => v.toLocaleString("en-NZ", { style: "currency", currency: "NZD", maximumFractionDigits: 0 });

/**
 * My team (Managers). The advisers in the team(s) this manager looks after, their forecasted sales and policies,
 * and one adviser at a time in detail. View only: a manager can open a policy but not change it.
 */
export default async function MyTeamPage({ searchParams }: { searchParams: { [key: string]: string | undefined } }) {
  const session = await requireManager();
  const me = await prisma.user.findUnique({ where: { id: session.user.id }, select: { managesTeams: true } });
  const manages = cleanTeams(me?.managesTeams ?? []);
  const team = pickTeam(manages, searchParams.team);

  if (!team) {
    return (
      <main className="page">
        <header className="page-head">
          <div>
            <h1 className="page-title">My team</h1>
          </div>
        </header>
        <div className="card px-6 py-12 text-center">
          <h2 className="section-title">You haven&apos;t been given a team yet</h2>
          <p className="mx-auto mt-2 max-w-md text-[0.875rem] text-slate-500">
            Ask a Super Admin to choose which team you manage, Domestic or Commercial, on the Users page. Your team&apos;s advisers and policies will show here.
          </p>
        </div>
      </main>
    );
  }

  const { month, from, to, adviserId } = searchParams;
  const range = dashboardRange(month, from, to);
  const dateFilter: Prisma.RenewalWhereInput = range ? { renewalDate: range } : {};
  const [advisers, monthOptions] = await Promise.all([
    prisma.user.findMany({ where: { role: "ADVISER", status: "ACTIVE", deletedAt: null, teams: { has: team } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    getMonthBreakdown(),
  ]);
  const periodLabel = isMonthKey(month) ? monthOptions.find((m) => m.key === month)?.label ?? month : range ? "the selected dates" : "all months";
  // Only this team's advisers can be opened here.
  const opened = adviserId && advisers.some((a) => a.id === adviserId) ? adviserId : null;
  const params = { ...searchParams, team };

  const header = (
    <>
      <header className="page-head">
        <div>
          <h1 className="page-title">{TEAM_LABELS[team]} team</h1>
          <p className="page-sub">Your advisers&apos; policies and forecasted sales. You can open any policy to see where it&apos;s up to.</p>
        </div>
      </header>
      {!opened && <TeamSwitch base={BASE} params={params} current={team} teams={manages} />}
      <div className="mb-5">
        <DashboardFilters basePath={BASE} monthOptions={monthOptions} advisers={advisers} current={params} />
      </div>
    </>
  );

  if (opened) {
    return (
      <main className="page">
        {header}
        {await OneAdviser({ adviserId: opened, dateFilter, range, month, searchParams: params, periodLabel, base: BASE, keep: ["team"], renewalsLink: false, backLabel: `Back to ${TEAM_LABELS[team]} team` })}
      </main>
    );
  }

  if (advisers.length === 0) {
    return (
      <main className="page">
        {header}
        <div className="card px-6 py-12 text-center">
          <h2 className="section-title">No advisers in the {TEAM_LABELS[team]} team yet</h2>
          <p className="mx-auto mt-2 max-w-md text-[0.875rem] text-slate-500">A Super Admin can add advisers to this team on the Users page.</p>
        </div>
      </main>
    );
  }

  // The whole team's figures, above the side-by-side table.
  const teamWhere: Prisma.RenewalWhereInput = { ...dateFilter, assignedAdviserId: { in: advisers.map((a) => a.id) } };
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const [summary, byStatus, overdue] = await Promise.all([
    getForecastSummary(teamWhere),
    getForecastByStatus(teamWhere),
    prisma.renewal.count({ where: { AND: [teamWhere, { renewalDate: { lt: today, gt: new Date(0) } }, { status: { in: OPEN_STATUSES as any } }] } }),
  ]);
  const secured = byStatus.find((s) => s.status === "RENEWED")?.total ?? 0;
  const securedPct = summary.total > 0 ? Math.round((secured / summary.total) * 100) : 0;
  const figures = [
    { label: "Forecasted sales", value: money(summary.total) },
    { label: "Policies", value: summary.count.toLocaleString("en-NZ"), note: `${advisers.length} adviser${advisers.length === 1 ? "" : "s"}` },
    { label: "Secured, renewed", value: money(secured), note: `${securedPct}% of forecast` },
    { label: "Overdue and still open", value: overdue.toLocaleString("en-NZ"), bad: overdue > 0 },
  ];

  return (
    <main className="page">
      {header}
      <section aria-label="Team summary" className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className="card px-4 py-4">
            <span className="block text-[0.75rem] text-slate-500 dark:text-slate-400">{f.label}</span>
            <span className={`figure num mt-1.5 block text-[1.625rem] leading-none ${f.bad ? "text-[#b42318] dark:text-[#f1998e]" : ""}`}>{f.value}</span>
            {f.note && <span className="mt-1.5 block text-[0.75rem] text-slate-500 dark:text-slate-400">{f.note}</span>}
          </div>
        ))}
      </section>
      {await TeamTable({ advisers, dateFilter, searchParams: params, periodLabel, base: BASE, keep: ["team"], onlyListed: true, title: "Advisers" })}
    </main>
  );
}
