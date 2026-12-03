import { Prisma } from "@prisma/client";
import { requireFeature } from "@/lib/featureFlags";
import { requireSuperAdmin } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { dashboardRange, isMonthKey } from "@/lib/dates";
import { getMonthBreakdown } from "@/lib/monthBreakdown";
import { isTeam } from "@/lib/teams";
import DashboardFilters from "@/components/DashboardFilters";
import InsightsTabs from "@/components/InsightsTabs";
import TeamSwitch from "@/components/insights/TeamSwitch";
import { OneAdviser, TeamTable } from "@/components/insights/AdviserViews";

export const dynamic = "force-dynamic";

const BASE = "/admin/dashboard/advisers";

/**
 * Insights → By adviser, for managers checking their team: every adviser's forecast side by side, and for one
 * adviser their figures, forecast by month and the list of their policies.
 */
export default async function AdviserInsightsPage({ searchParams }: { searchParams: { [key: string]: string | undefined } }) {
  await requireFeature("dashboard");
  await requireSuperAdmin();
  const { month, from, to, adviserId } = searchParams;
  // Optional team filter (Domestic / Commercial); without it everyone is shown as before.
  const team = isTeam(searchParams.team) ? searchParams.team : null;
  const range = dashboardRange(month, from, to);
  const dateFilter: Prisma.RenewalWhereInput = range ? { renewalDate: range } : {};
  const [advisers, monthOptions] = await Promise.all([
    prisma.user.findMany({ where: { role: "ADVISER", status: "ACTIVE", deletedAt: null, ...(team ? { teams: { has: team } } : {}) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    getMonthBreakdown(),
  ]);
  const periodLabel = isMonthKey(month) ? monthOptions.find((m) => m.key === month)?.label ?? month : range ? "the selected dates" : "all months";

  const header = (
    <>
      <header className="page-head">
        <div>
          <h1 className="page-title">Insights</h1>
          <p className="page-sub">Each adviser&apos;s forecasted sales and policies, from the invoice total of each policy&apos;s renewal month.</p>
        </div>
      </header>
      <InsightsTabs active="advisers" />
      {!adviserId && <TeamSwitch base={BASE} params={searchParams} current={team} withEveryone />}
      <div className="mb-5">
        <DashboardFilters basePath={BASE} monthOptions={monthOptions} advisers={advisers} current={searchParams} />
      </div>
    </>
  );

  return <main className="page">{header}{adviserId ? await OneAdviser({ adviserId, dateFilter, range, month, searchParams, periodLabel, base: BASE, keep: ["team"] }) : await TeamTable({ advisers, dateFilter, searchParams, periodLabel, base: BASE, keep: ["team"], onlyListed: !!team, title: team ? (team === "DOMESTIC" ? "Domestic team" : "Commercial team") : "Team" })}</main>;
}

