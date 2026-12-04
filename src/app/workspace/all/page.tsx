import { redirect } from "next/navigation";
import { requireSession } from "@/lib/guards";
import { requireFeature } from "@/lib/featureFlags";
import { prisma } from "@/lib/prisma";
import { allRenewalsWhere } from "@/lib/renewalFilters";
import { getMonthBreakdown } from "@/lib/monthBreakdown";
import WorkspaceFilters from "../WorkspaceFilters";
import WorkspacePager from "../WorkspacePager";
import AllRenewalsTable from "./AllRenewalsTable";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

/**
 * All renewals for advisers (added 2026-12-04). Every renewal in both portfolios, so an adviser can find a client's
 * policy. They open only their own; for any other open policy they can ask for it to be moved to them, and a Super
 * Admin approves or declines on Transfer requests.
 */
export default async function AllRenewalsPage({ searchParams }: { searchParams: { [key: string]: string | undefined } }) {
  const session = await requireSession();
  if (session.user.role !== "ADVISER") redirect("/workspace");
  await requireFeature("transfers");

  const where = allRenewalsWhere(searchParams);
  const page = Math.max(1, Math.floor(Number(searchParams.page)) || 1);
  const [renewals, total, months] = await Promise.all([
    prisma.renewal.findMany({
      where,
      orderBy: [{ renewalDate: "asc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        clientName: true,
        policyNumber: true,
        insurer: true,
        company: true,
        bookType: true,
        renewalDate: true,
        status: true,
        assignedAdviserId: true,
        assignedAdviser: { select: { name: true } },
        transferRequests: {
          where: { requestedById: session.user.id, status: { in: ["PENDING", "DECLINED"] } },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { status: true, createdAt: true, decidedAt: true, decisionNote: true },
        },
      },
    }),
    prisma.renewal.count({ where }),
    getMonthBreakdown(),
  ]);

  const rows = renewals.map((r) => {
    const last = r.transferRequests[0];
    return {
      id: r.id,
      clientName: r.clientName,
      policyNumber: r.policyNumber,
      insurer: r.insurer,
      company: r.company,
      bookType: r.bookType,
      renewalDate: r.renewalDate ? r.renewalDate.toISOString() : null,
      status: r.status,
      mine: r.assignedAdviserId === session.user.id,
      heldBy: r.assignedAdviser?.name ?? null,
      pendingSince: last?.status === "PENDING" ? last.createdAt.toISOString() : null,
      declined: last?.status === "DECLINED" ? { at: (last.decidedAt ?? last.createdAt).toISOString(), note: last.decisionNote } : null,
    };
  });

  return (
    <main className="page" style={{ maxWidth: 1360 }}>
      <header className="page-head">
        <div>
          <h1 className="page-title">All renewals</h1>
          <p className="page-sub">
            Every renewal in Cactus and Blanket. You can open the ones assigned to you. For any other open policy, ask for it to be
            moved to you and an admin will decide.
          </p>
        </div>
      </header>
      <WorkspaceFilters months={months.map((m) => ({ key: m.key, label: m.label, count: m.count }))} />
      <AllRenewalsTable rows={rows} />
      <WorkspacePager page={page} pageSize={PAGE_SIZE} total={total} params={searchParams} basePath="/workspace/all" />
    </main>
  );
}
