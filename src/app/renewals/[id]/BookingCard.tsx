"use client";

import Link from "next/link";
import { useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "@/components/icons";

type Appt = { id: string; startsAt: string; clientName: string; status: string };

/**
 * Client booking on a renewal: upcoming appointments, and for the policy's adviser the renewal invitation
 * (opened in their own email, with this policy's booking link) and the link to copy.
 */
export default function BookingCard({
  renewalId,
  appointments,
  canInvite,
  bookingLink,
  setupNeeded,
  invite,
}: {
  renewalId: string;
  appointments: Appt[];
  canInvite: boolean;
  bookingLink: string | null;
  setupNeeded: boolean;
  invite: { to: string; subject: string; body: string; from: string } | null;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const when = (iso: string) => new Date(iso).toLocaleString("en-NZ", { timeZone: "Pacific/Auckland", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const next = appointments.find((a) => a.status === "BOOKED");

  if (!canInvite && appointments.length === 0) return null;

  return (
    <div className="card p-5">
      <h2 className="text-[0.875rem] font-semibold text-slate-900 dark:text-slate-100">Client booking</h2>
      {next ? (
        <div className="mt-1.5 text-[0.8125rem]">
          <p className="font-medium text-slate-900 dark:text-slate-100">{when(next.startsAt)}</p>
          <p className="text-slate-600 dark:text-slate-400">with {next.clientName}</p>
          <a href={`/api/appointments/${next.id}/ics`} className="mt-1 inline-block font-medium text-brand-700 hover:underline dark:text-brand-300">Add to calendar</a>
        </div>
      ) : appointments.length > 0 ? (
        <p className="mt-1.5 text-[0.8125rem] text-slate-500">Last appointment {when(appointments[0].startsAt)} ({appointments[0].status === "CANCELLED" ? "cancelled" : appointments[0].status === "NO_SHOW" ? "no-show" : "done"}).</p>
      ) : (
        <p className="mt-1.5 text-[0.8125rem] text-slate-500">No appointment yet.</p>
      )}

      {canInvite &&
        (setupNeeded ? (
          <p className="mt-3 text-[0.8125rem] text-slate-600 dark:text-slate-400">
            <Link href="/workspace/bookings" className="font-medium text-brand-700 hover:underline dark:text-brand-300">Set up your booking page</Link> to send renewal invitations.
          </p>
        ) : (
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => setOpen(true)} className="btn-primary flex-1 justify-center px-3 py-2 text-[0.8125rem]">
              Send renewal invitation
            </button>
            <button
              type="button"
              onClick={() => { navigator.clipboard.writeText(bookingLink!); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
              className="btn-secondary w-[6.75rem] justify-center px-3 py-2 text-[0.8125rem]"
            >
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        ))}

      {open && invite && createPortal(<InvitationDialog renewalId={renewalId} invite={invite} onClose={() => setOpen(false)} />, document.body)}
    </div>
  );
}

function InvitationDialog({ renewalId, invite, onClose }: { renewalId: string; invite: { to: string; subject: string; body: string; from: string }; onClose: () => void }) {
  const [to, setTo] = useState(invite.to);
  const [subject, setSubject] = useState(invite.subject);
  const [body, setBody] = useState(invite.body);
  const [copied, setCopied] = useState(false);

  const record = () => fetch(`/api/renewals/${renewalId}/invitation`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to }) }).catch(() => {});
  const gmail = () => {
    const u = new URL("https://mail.google.com/mail/");
    u.searchParams.set("authuser", invite.from);
    u.searchParams.set("view", "cm");
    u.searchParams.set("fs", "1");
    u.searchParams.set("to", to);
    u.searchParams.set("su", subject);
    u.searchParams.set("body", body);
    record();
    window.open(u.toString(), "_blank", "noopener");
    onClose();
  };
  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const label = "mb-1.5 block text-[0.8125rem] font-medium text-slate-700 dark:text-slate-300";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
      <div className="rs-backdrop absolute inset-0 bg-slate-950/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="inv-title" className="rs-dialog relative flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-pop dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between px-6 pb-2 pt-5">
          <h2 id="inv-title" className="text-[1.125rem] font-semibold tracking-[-0.01em] text-slate-900 dark:text-slate-50">Send renewal invitation</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100">
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-2 pt-2">
          <div>
            <label htmlFor="inv-to" className={label}>To</label>
            <input id="inv-to" type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Client's email address" className="input w-full" />
            {!invite.to && <p className="mt-1 text-[0.75rem] text-slate-500">There&apos;s no email saved for this client. Add one under Details so it&apos;s filled in next time.</p>}
          </div>
          <div>
            <label htmlFor="inv-su" className={label}>Subject</label>
            <input id="inv-su" value={subject} onChange={(e) => setSubject(e.target.value)} className="input w-full" />
          </div>
          <div>
            <label htmlFor="inv-body" className={label}>Message</label>
            <textarea id="inv-body" value={body} onChange={(e) => setBody(e.target.value)} rows={12} className="input w-full resize-y text-[0.875rem] leading-relaxed" />
          </div>
          <p className="text-[0.75rem] text-slate-500">This opens in your own email ({invite.from}) so the client can reply to you. Check it, then press Send there.</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex gap-1">
            <button type="button" onClick={() => { navigator.clipboard.writeText(body); setCopied(true); setTimeout(() => setCopied(false), 1500); record(); }} className="btn-ghost w-[7.5rem] justify-center px-3 py-2 text-[0.8125rem]">
              {copied ? "Copied" : "Copy message"}
            </button>
            <a href={mailto} onClick={() => { record(); onClose(); }} className="btn-ghost px-3 py-2 text-[0.8125rem]">Other email app</a>
          </div>
          <button type="button" onClick={gmail} disabled={!to.trim()} className="btn-primary px-4 py-2 text-[0.875rem]">Open in Gmail</button>
        </div>
      </div>
    </div>
  );
}
