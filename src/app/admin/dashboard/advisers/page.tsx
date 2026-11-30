import Link from "next/link";
import { Prisma } from "@prisma/client";
import { requireFeature } from "@/lib/featureFlags";
import { requireSuperAdmin } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { dashboardRange, isMonthKey } from "@/lib/dates";
import { getMonthBreakdown } from "@/lib/monthBreakdown";
import { getForecastByStatus, getForecastSummary, getMonthlyForecast } from "@/lib/forecast";
import { daysUntil, dueChip, dueTone } from "@/lib/deadlines";
import { OPEN_STATUSES } from "@/lib/statusFlow";

const CLOSED_STATUSES = ["RENEWED", "CANCELLED", "LAPSED"] as const;
import DashboardFilters from "@/components/DashboardFilters";
import InsightsTabs from "@/components/InsightsTabs";
import TrendChart from "@/components/charts/TrendChart";
import StatusPieChart from "@/components/charts/StatusPieChart";
import { CompanyBadge, StatusBadge } from "@/components/Badges";
import WorkspacePager from "@/app/workspace/WorkspacePager";

export const dynamic = "force-dynamic";

const BASE = "/admin/dashboard/advisers";
const PAGE_SIZE = 50;
const money = (v: number) => v.toLocaleString("en-NZ", { style: "currency", currency: "NZD", maximumFractionDigits: 0 });

/**
 * Insights → By adviser, for managers checking their team: every adviser's forecast side by side, and for one
 * adviser their figures, forecast by month and the list of their policies.
 */
export default async function AdviserInsightsPage({ searchParams }: { searchParams: { [key: string]: string | undefined } }) {
  await requireFeature("dashboard");
  await requireSuperAdmin();
  const { month, from, to, adviserId } = searchParams;
  const range = dashboardRange(month, from, to);
  const dateFilter: Prisma.RenewalWhereInput = range ? { renewalDate: range } : {};
  const [advisers, monthOptions] = await Promise.all([
    prisma.user.findMany({ where: { role: "ADVISER", status: "ACTIVE", deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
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
      <div className="mb-5">
        <DashboardFilters basePath={BASE} monthOptions={monthOptions} advisers={advisers} current={searchParams} />
      </div>
    </>
  );

  return <main className="page">{header}{adviserId ? await OneAdviser({ adviserId, dateFilter, range, month, searchParams, periodLabel }) : await Team({ advisers, dateFilter, searchParams, periodLabel })}</main>;
}

/** Everyone side by side. Click a name to see their policies. */
async function Team({ advisers, dateFilter, searchParams, periodLabel }: { advisers: { id: string; name: string }[]; dateFilter: Prisma.RenewalWhereInput; searchParams: Record<string, string | undefined>; periodLabel: string }) {
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const dated: Prisma.RenewalWhereInput = { AND: [dateFilter, { renewalDate: { gt: new Date(0) } }] };
  const [byStatus, overdue] = await Promise.all([
    prisma.renewal.groupBy({ by: ["assignedAdviserId", "status"], where: dated, _sum: { invoiceTotal: true }, _count: { _all: true } }),
    prisma.renewal.groupBy({ by: ["assignedAdviserId"], where: { AND: [dated, { renewalDate: { lt: today } }, { status: { in: OPEN_STATUSES as any } }] }, _count: { _all: true } }),
  ]);
  type Row = { id: string | null; name: string; policies: number; open: number; overdue: number; forecast: number; secured: number };
  const rows = new Map<string, Row>();
  const key = (id: string | null) => id ?? "none";
  for (const a of advisers) rows.set(a.id, { id: a.id, name: a.name, policies: 0, open: 0, overdue: 0, forecast: 0, secured: 0 });
  const nameless = new Set<string>();
  for (const g of byStatus) {
    const k = key(g.assignedAdviserId);
    if (!rows.has(k)) { rows.set(k, { id: g.assignedAdviserId, name: g.assignedAdviserId ? "" : "Not assigned", policies: 0, open: 0, overdue: 0, forecast: 0, secured: 0 }); if (g.assignedAdviserId) nameless.add(g.assignedAdviserId); }
    const r = rows.get(k)!;
    r.policies += g._count._all;
    r.forecast += g._sum.invoiceTotal ?? 0;
    if (g.status === "RENEWED") r.secured += g._sum.invoiceTotal ?? 0;
    if (!(CLOSED_STATUSES as readonly string[]).includes(g.status)) r.open += g._count._all;
  }
  for (const g of overdue) rows.get(key(g.assignedAdviserId))!.overdue = g._count._all;
  if (nameless.size) {
    // Former advisers who still hold renewals.
    const people = await prisma.user.findMany({ where: { id: { in: [...nameless] } }, select: { id: true, name: true } });
    for (const p of people) rows.get(p.id)!.name = `${p.name} (inactive)`;
  }
  const list = [...rows.values()].sort((a, b) => (a.id === null ? 1 : b.id === null ? -1 : b.forecast - a.forecast));
  const total = list.reduce((n, r) => n + r.forecast, 0);
  const max = Math.max(1, ...list.map((r) => r.forecast));
  const link = (id: string) => {
    const usp = new URLSearchParams();
    for (const k of ["month", "from", "to"]) if (searchParams[k]) usp.set(k, searchParams[k]!);
    usp.set("adviserId", id);
    return `${BASE}?${usp}`;
  };

  return (
    <section className="card overflow-x-auto">
      <div className="flex items-baseline justify-between gap-3 px-3 pb-2 pt-5">
        <h2 className="section-title">Team, {periodLabel}</h2>
        <p className="text-[0.8125rem] text-slate-500">Forecast {money(total)}. Select a name to see their policies.</p>
      </div>
      <table className="tbl">
        <thead>
          <tr>
            <th>Adviser</th>
            <th className="!text-right">Policies</th>
            <th className="!text-right">Still open</th>
            <th className="!text-right">Overdue</th>
            <th className="!text-right">Forecasted sales</th>
            <th className="w-[22%]"><span className="sr-only">Share of forecast</span></th>
            <th className="!text-right">Secured, renewed</th>
          </tr>
        </thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.id ?? "none"}>
              <td className="font-medium">
                {r.id ? <Link href={link(r.id)} className="text-slate-900 hover:underline dark:text-slate-100">{r.name}</Link> : <span className="text-slate-500">{r.name}</span>}
              </td>
              <td className="num text-right">{r.policies}</td>
              <td className="num text-right">{r.open}</td>
              <td className={`num text-right ${r.overdue ? "text-[#b42318] dark:text-[#f1998e]" : "text-slate-400"}`}>{r.overdue}</td>
              <td className="num text-right font-medium">{money(r.forecast)}</td>
              <td>
                <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <span className="block h-full rounded-full bg-brand-600 dark:bg-brand-400" style={{ width: `${(r.forecast / max) * 100}%` }} />
                </span>
              </td>
              <td className="num text-right">
                {money(r.secured)}
                <span className="ml-1.5 text-[0.75rem] text-slate-500">{r.forecast ? Math.round((r.secured / r.forecast) * 100) : 0}%</span>
              </td>
            </tr>
          ))}
          {list.length === 0 && (
            <tr><td colSpan={7} className="py-10 text-center text-slate-500">No renewals in {periodLabel}.</td></tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

/** One adviser: their figures, forecast by month, status split, and their policies. */
async function OneAdviser({ adviserId, dateFilter, range, month, searchParams, periodLabel }: { adviserId: string; dateFilter: Prisma.RenewalWhereInput; range: unknown; month?: string; searchParams: Record<string, string | undefined>; periodLabel: string }) {
  const own: Prisma.RenewalWhereInput = { assignedAdviserId: adviserId };
  const listWhere: Prisma.RenewalWhereInput = { ...dateFilter, ...own };
  const trendWhere: Prisma.RenewalWhereInput = { ...(range && !isMonthKey(month) ? dateFilter : {}), ...own };
  const page = Math.max(1, Math.floor(Number(searchParams.page)) || 1);
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const [person, summary, monthly, byStatus, overdue, total, policies] = await Promise.all([
    prisma.user.findUnique({ where: { id: adviserId }, select: { name: true } }),
    getForecastSummary(listWhere),
    getMonthlyForecast(trendWhere),
    getForecastByStatus(listWhere),
    prisma.renewal.count({ where: { AND: [listWhere, { renewalDate: { lt: today, gt: new Date(0) } }, { status: { in: OPEN_STATUSES as any } }] } }),
    prisma.renewal.count({ where: listWhere }),
    prisma.renewal.findMany({
      where: listWhere,
      orderBy: [{ renewalDate: "asc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, clientName: true, policyNumber: true, insurer: true, company: true, bookType: true, renewalDate: true, invoiceTotal: true, status: true },
    }),
  ]);
  const secured = byStatus.find((s) => s.status === "RENEWED")?.total ?? 0;
  const securedPct = summary.total > 0 ? Math.round((secured / summary.total) * 100) : 0;
  const figures = [
    { label: "Forecasted sales", value: money(summary.total) },
    { label: "Policies", value: summary.count.toLocaleString("en-NZ") },
    { label: "Secured, renewed", value: money(secured), note: `${securedPct}% of forecast` },
    { label: "Overdue and still open", value: overdue.toLocaleString("en-NZ"), bad: overdue > 0 },
  ];
  const back = new URLSearchParams();
  for (const k of ["month", "from", "to"]) if (searchParams[k]) back.set(k, searchParams[k]!);
  const inRenewals = new URLSearchParams({ adviserId, ...(isMonthKey(month) ? { month: month! } : {}) });

  return (
    <>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-[1.25rem] font-semibold tracking-[-0.01em] text-slate-900 dark:text-slate-50">
          {person?.name ?? "Adviser"} <span className="text-[0.9375rem] font-normal text-slate-500">· {periodLabel}</span>
        </h2>
        <div className="flex gap-4 text-[0.8125rem] font-medium">
          <Link href={`${BASE}${back.size ? `?${back}` : ""}`} className="text-slate-600 hover:underline dark:text-slate-300">Back to the team</Link>
          <Link href={`/admin/renewals?${inRenewals}`} className="text-brand-700 hover:underline dark:text-brand-300">Open in Renewals</Link>
        </div>
      </div>

      <section aria-label="Summary" className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className="card px-4 py-4">
            <span className="block text-[0.75rem] text-slate-500 dark:text-slate-400">{f.label}</span>
            <span className={`figure num mt-1.5 block text-[1.625rem] leading-none ${f.bad ? "text-[#b42318] dark:text-[#f1998e]" : ""}`}>{f.value}</span>
            {f.note && <span className="mt-1.5 block text-[0.75rem] text-slate-500 dark:text-slate-400">{f.note}</span>}
          </div>
        ))}
      </section>

      <div className="mb-5 grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="card p-5">
          <h2 className="section-title mb-2">Forecast by renewal month</h2>
          <TrendChart data={monthly} />
        </section>
        <section className="card p-5">
          <h2 className="section-title mb-4">Where their policies stand</h2>
          <StatusPieChart height={200} data={byStatus.map((s) => ({ label: s.label, status: s.status, total: s.total, count: s.count }))} />
        </section>
      </div>

      <section className="card overflow-x-auto">
        <div className="flex items-baseline justify-between gap-3 px-3 pb-2 pt-5">
          <h2 className="section-title">Policies <span className="font-normal text-slate-500">{total}</span></h2>
          <p className="text-[0.8125rem] text-slate-500">Soonest renewal first</p>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>Client and policy</th>
              <th>Insurer</th>
              <th>Portfolio</th>
              <th>Renews</th>
              <th>Status</th>
              <th className="!text-right">Invoice total</th>
            </tr>
          </thead>
          <tbody>
            {policies.map((r) => {
              const days = r.renewalDate && r.renewalDate.getTime() > 0 ? daysUntil(r.renewalDate) : null;
              const closed = (CLOSED_STATUSES as readonly string[]).includes(r.status);
              return (
                <tr key={r.id}>
                  <td>
                    <Link href={`/renewals/${r.id}`} className="block max-w-[18rem] truncate font-medium text-slate-900 hover:underline dark:text-slate-100">{r.clientName}</Link>
                    <span className="text-[0.8125rem] text-slate-500">{r.policyNumber}</span>
                  </td>
                  <td><span className="block max-w-[11rem] truncate" title={r.insurer ?? ""}>{r.insurer || "—"}</span></td>
                  <td><CompanyBadge company={r.company} /><span className="block text-[0.75rem] text-slate-500">{r.bookType === "CONTRACT_WORKS" ? "Contract works" : "Renewals"}</span></td>
                  <td className="whitespace-nowrap">
                    {days != null ? r.renewalDate!.toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : <span className="text-slate-400">—</span>}
                    {days != null && !closed && days <= 30 && <span className={`block text-[0.75rem] ${dueTone(days)}`}>{dueChip(days)}</span>}
                  </td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="num text-right">{money(r.invoiceTotal ?? 0)}</td>
                </tr>
              );
            })}
            {policies.length === 0 && (
              <tr><td colSpan={6} className="py-10 text-center text-slate-500">No policies for {person?.name ?? "this adviser"} in {periodLabel}.</td></tr>
            )}
          </tbody>
        </table>
        <div className="px-3 pb-4">
          <WorkspacePager page={page} pageSize={PAGE_SIZE} total={total} params={searchParams} basePath={BASE} />
        </div>
      </section>
    </>
  );
}
