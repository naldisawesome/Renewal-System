"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { StatusBadge, CompanyBadge, BookTypeBadge } from "@/components/Badges";
import Spinner from "@/components/Spinner";
import { daysUntil, dueWindow, dueChip, dueTone } from "@/lib/deadlines";

export type AllRow = {
  id: string;
  clientName: string;
  policyNumber: string;
  insurer: string | null;
  company: string;
  bookType: string;
  renewalDate: string | null;
  status: string;
  mine: boolean;
  heldBy: string | null;
  pendingSince: string | null;
  declined: { at: string; note: string | null } | null;
};

const CLOSED = ["RENEWED", "CANCELLED", "LAPSED"];
const day = (iso: string) => new Date(iso).toLocaleDateString("en-NZ", { day: "numeric", month: "short" });

export default function AllRenewalsTable({ rows }: { rows: AllRow[] }) {
  const [asking, setAsking] = useState<AllRow | null>(null);
  const muted = "text-slate-500 dark:text-slate-400";
  return (
    <>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Client and policy</th>
              <th>Renews</th>
              <th>Portfolio</th>
              <th className="hidden lg:table-cell">Insurer</th>
              <th>Adviser</th>
              <th>Status</th>
              <th className="text-right">
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const days = daysUntil(r.renewalDate);
              const soon = dueWindow(r.renewalDate, r.status) != null;
              const closed = CLOSED.includes(r.status);
              return (
                <tr key={r.id}>
                  <td>
                    {r.mine ? (
                      <Link href={`/renewals/${r.id}`} className="block max-w-[16rem] truncate font-medium text-slate-900 decoration-slate-300 underline-offset-4 hover:underline dark:text-slate-100" title={r.clientName}>
                        {r.clientName}
                      </Link>
                    ) : (
                      <span className="block max-w-[16rem] truncate font-medium text-slate-900 dark:text-slate-100" title={r.clientName}>
                        {r.clientName}
                      </span>
                    )}
                    <span className={`block text-[0.8125rem] ${muted}`}>{r.policyNumber}</span>
                  </td>
                  <td className="whitespace-nowrap">
                    <span className="block">
                      {r.renewalDate ? new Date(r.renewalDate).toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : <span className={muted}>—</span>}
                    </span>
                    {soon && days != null && <span className={`text-[0.75rem] ${dueTone(days)}`}>{dueChip(days)}</span>}
                  </td>
                  <td>
                    <div className="flex flex-col leading-tight">
                      <CompanyBadge company={r.company} />
                      <BookTypeBadge bookType={r.bookType} />
                    </div>
                  </td>
                  <td className="hidden lg:table-cell">{r.insurer || <span className={muted}>—</span>}</td>
                  <td className="whitespace-nowrap">
                    {r.mine ? <span className="font-medium text-brand-700 dark:text-brand-300">You</span> : r.heldBy ?? <span className={muted}>Not assigned</span>}
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="whitespace-nowrap text-right">
                    {r.mine ? (
                      <Link href={`/renewals/${r.id}`} className="btn-secondary px-3 py-1.5 text-[0.8125rem]">
                        Open
                      </Link>
                    ) : closed ? (
                      <span className={`text-[0.8125rem] ${muted}`}>Finished</span>
                    ) : r.pendingSince ? (
                      <PendingCell row={r} />
                    ) : (
                      <span className="inline-flex flex-col items-end">
                        <button type="button" onClick={() => setAsking(r)} className="btn-primary px-3 py-1.5 text-[0.8125rem]">
                          Request transfer
                        </button>
                        {r.declined && (
                          <span className={`mt-1 text-[0.75rem] ${muted}`} title={r.declined.note || undefined}>
                            Last request declined {day(r.declined.at)}
                          </span>
                        )}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="!py-16 text-center text-slate-500">
                  No renewals match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {asking && <AskDialog row={asking} onClose={() => setAsking(null)} />}
    </>
  );
}

/** A request that's waiting: when it was sent, and a way to take it back. */
function PendingCell({ row }: { row: AllRow }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function cancel() {
    setBusy(true);
    const res = await fetch(`/api/renewals/${row.id}/transfer-request`, { method: "DELETE" }).catch(() => null);
    setBusy(false);
    if (res?.ok) router.refresh();
  }
  return (
    <span className="inline-flex items-center gap-2">
      <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[0.75rem] font-medium text-brand-700 dark:bg-brand-900/50 dark:text-brand-200">
        Requested {day(row.pendingSince!)}
      </span>
      <button type="button" onClick={cancel} disabled={busy} className="btn-ghost px-2 py-1 text-[0.8125rem]">
        {busy ? "Cancelling…" : "Cancel"}
      </button>
    </span>
  );
}

/** Asking for a policy: who has it now, an optional reason, and Send. */
function AskDialog({ row, onClose }: { row: AllRow; onClose: () => void }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = useId();
  async function send() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/renewals/${row.id}/transfer-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "That didn't work. Try again.");
      onClose();
      router.refresh();
    } catch (e: any) {
      setError(e.message);
      setBusy(false);
    }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`}>
      <div className="rs-backdrop absolute inset-0 bg-slate-950/40" onClick={() => !busy && onClose()} />
      <div className="rs-dialog relative w-full max-w-md rounded-2xl bg-[color:var(--surface)] p-6 shadow-pop">
        <h2 id={`${id}-t`} className="text-[1.0625rem] font-semibold text-slate-900 dark:text-slate-50">
          Request transfer
        </h2>
        <p className="mt-1.5 text-[0.875rem] text-slate-600 dark:text-slate-300">
          <span className="font-medium text-slate-900 dark:text-slate-100">{row.clientName}</span> ({row.policyNumber}) is{" "}
          {row.heldBy ? <>with {row.heldBy}</> : <>not assigned yet</>}. An admin approves it before it moves to you.
        </p>
        <label htmlFor={`${id}-r`} className="label mt-4">
          Why should it move to you? <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          id={`${id}-r`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={300}
          rows={3}
          autoFocus
          placeholder="For example: I look after this client's other policies."
          className="input w-full resize-y"
        />
        {error && (
          <p className="alert-error mt-3" role="alert">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="btn-ghost">
            Back
          </button>
          <button type="button" onClick={send} disabled={busy} aria-busy={busy} className="btn-primary">
            {busy && <Spinner />}
            {busy ? "Sending…" : "Send request"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
