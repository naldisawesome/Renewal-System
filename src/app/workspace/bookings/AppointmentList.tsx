"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Row = {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  notes: string | null;
  startsAt: string;
  endsAt: string;
  status: string;
  renewal: { id: string; clientName: string; policyNumber: string } | null;
};

const STATUS: Record<string, { label: string; tone: string }> = {
  BOOKED: { label: "Booked", tone: "bg-brand-50 text-brand-800 dark:bg-brand-900/50 dark:text-brand-200" },
  PAST: { label: "How did it go?", tone: "bg-[#f6e7d3] text-[#8a4f12] dark:bg-[#3a2a14] dark:text-[#e8b97c]" },
  COMPLETED: { label: "Done", tone: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  NO_SHOW: { label: "No-show", tone: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  CANCELLED: { label: "Cancelled", tone: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400" },
};

export default function AppointmentList({ upcoming, recent, timezone, hasPage }: { upcoming: Row[]; recent: Row[]; timezone: string; hasPage: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-NZ", { timeZone: timezone, weekday: "short", day: "numeric", month: "short" });
  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-NZ", { timeZone: timezone, hour: "numeric", minute: "2-digit" });

  async function set(id: string, status: string) {
    if (status === "CANCELLED" && !window.confirm("Cancel this appointment? The client isn't told automatically, so let them know.")) return;
    setBusy(id);
    setError("");
    const res = await fetch(`/api/appointments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    const data = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) setError(data.error || "That didn't work. Try again.");
    else router.refresh();
  }

  const item = (a: Row, past: boolean) => {
    const s = STATUS[a.status] ?? STATUS.BOOKED;
    return (
      <li key={a.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto] sm:items-center">
        <div>
          <p className="text-[0.875rem] font-semibold text-slate-900 dark:text-slate-100">{day(a.startsAt)}</p>
          <p className="num text-[0.8125rem] text-slate-500">{time(a.startsAt)} – {time(a.endsAt)}</p>
        </div>
        <div className="min-w-0">
          <p className="truncate text-[0.875rem] font-medium text-slate-900 dark:text-slate-100">
            {a.clientName}
            <span className={`ml-2 rounded-full px-2 py-0.5 text-[0.6875rem] font-medium ${s.tone}`}>{s.label}</span>
          </p>
          <p className="truncate text-[0.8125rem] text-slate-500">
            {a.renewal ? (
              <Link href={`/renewals/${a.renewal.id}`} className="text-brand-700 hover:underline dark:text-brand-300">{a.renewal.policyNumber}</Link>
            ) : (
              "General booking"
            )}
            {" · "}
            <a href={`mailto:${a.clientEmail}`} className="hover:underline">{a.clientEmail}</a>
            {a.clientPhone ? ` · ${a.clientPhone}` : ""}
          </p>
          {a.notes && <p className="mt-1 line-clamp-2 text-[0.8125rem] text-slate-600 dark:text-slate-400">&ldquo;{a.notes}&rdquo;</p>}
        </div>
        <div className="flex flex-wrap items-center gap-1 sm:justify-end">
          {!past && a.status === "BOOKED" && (
            <>
              <a href={`/api/appointments/${a.id}/ics`} className="btn-ghost px-2.5 py-1.5 text-[0.8125rem]">Add to calendar</a>
              <button type="button" disabled={busy === a.id} onClick={() => set(a.id, "CANCELLED")} className="btn-ghost px-2.5 py-1.5 text-[0.8125rem]">Cancel</button>
            </>
          )}
          {a.status === "PAST" && (
            <>
              <button type="button" disabled={busy === a.id} onClick={() => set(a.id, "COMPLETED")} className="btn-secondary px-2.5 py-1.5 text-[0.8125rem]">Done</button>
              <button type="button" disabled={busy === a.id} onClick={() => set(a.id, "NO_SHOW")} className="btn-ghost px-2.5 py-1.5 text-[0.8125rem]">No-show</button>
            </>
          )}
        </div>
      </li>
    );
  };

  return (
    <section aria-labelledby="appts" className="mb-8">
      <h2 id="appts" className="mb-3 text-[0.9375rem] font-semibold text-slate-900 dark:text-slate-100">
        Coming up <span className="ml-1 text-slate-500">{upcoming.length}</span>
      </h2>
      {error && <p className="alert-error mb-3" role="alert">{error}</p>}
      {upcoming.length === 0 ? (
        <p className="card p-5 text-[0.875rem] text-slate-500">
          {hasPage
            ? "No appointments booked yet. Send a renewal invitation from any of your policies, and bookings will show here."
            : "Set up your booking page below, then send renewal invitations from your policies."}
        </p>
      ) : (
        <ul className="card divide-y divide-slate-100 dark:divide-slate-800/70">{upcoming.map((a) => item(a, false))}</ul>
      )}
      {recent.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-[0.8125rem] font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">Past and cancelled ({recent.length})</summary>
          <ul className="card mt-3 divide-y divide-slate-100 dark:divide-slate-800/70">{recent.map((a) => item(a, true))}</ul>
        </details>
      )}
    </section>
  );
}
