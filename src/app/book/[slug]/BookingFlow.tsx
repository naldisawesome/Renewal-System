"use client";

import { useMemo, useState } from "react";
import Spinner from "@/components/Spinner";
import { CheckIcon } from "@/components/icons";

type Day = { date: string; slots: string[] };

/** Pick a day, pick a time, give your details, done. Times are shown in the adviser's time zone. */
export default function BookingFlow({
  slug,
  token,
  days: initialDays,
  timezone,
  tzLabel,
  durationMins,
  adviserName,
  prefillName,
}: {
  slug: string;
  token: string;
  days: Day[];
  timezone: string;
  tzLabel: string;
  durationMins: number;
  adviserName: string;
  prefillName: string;
}) {
  const [days, setDays] = useState(initialDays);
  const [date, setDate] = useState(initialDays[0]?.date ?? "");
  const [week, setWeek] = useState(0);
  const [slot, setSlot] = useState("");
  const [name, setName] = useState(prefillName);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ id: string; startsAt: string; ics: string } | null>(null);

  const dayLabel = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-NZ", { timeZone: "UTC", ...opts });
  const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString("en-NZ", { timeZone: timezone, hour: "numeric", minute: "2-digit" });
  const longLabel = (iso: string) => new Date(iso).toLocaleString("en-NZ", { timeZone: timezone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const slots = useMemo(() => days.find((d) => d.date === date)?.slots ?? [], [days, date]);
  // Seven days with free times at a time, so the row always fits.
  const PER = 7;
  const pages = Math.max(1, Math.ceil(days.length / PER));
  const shown = days.slice(week * PER, week * PER + PER);

  async function book(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/book/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start: slot, name, email, phone: phone || undefined, notes: notes || undefined, r: token || undefined, website: website || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setDone({ id: data.id, startsAt: data.startsAt, ics: data.ics });
      } else {
        setError(data.error || "That didn't go through. Please try again.");
        if (res.status === 409 && data.days) {
          setDays(data.days);
          setSlot("");
          setWeek(0);
          setDate(data.days[0]?.date ?? "");
        }
      }
    } catch {
      setError("Couldn't connect. Check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section className="card p-6 sm:p-8" aria-live="polite">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-white"><CheckIcon size={20} /></span>
        <h2 className="mt-4 text-[1.25rem] font-semibold tracking-[-0.01em] text-slate-900 dark:text-slate-50">You&apos;re booked in</h2>
        <p className="mt-2 text-[0.9375rem] text-slate-700 dark:text-slate-300">
          {longLabel(done.startsAt)} ({tzLabel} time) with {adviserName}.
        </p>
        <p className="mt-1 text-[0.875rem] text-slate-500">{adviserName} has been told. If you need to change the time, reply to their email.</p>
        <a href={done.ics} className="btn-secondary mt-5 inline-flex px-4 py-2 text-[0.875rem]">Add to my calendar</a>
      </section>
    );
  }

  if (days.length === 0) {
    return (
      <section className="card p-6 sm:p-8">
        <h2 className="text-[1.0625rem] font-semibold text-slate-900 dark:text-slate-50">No times free right now</h2>
        <p className="mt-2 text-[0.875rem] text-slate-600 dark:text-slate-400">Please reply to {adviserName}&apos;s email and they&apos;ll arrange a time with you.</p>
      </section>
    );
  }

  return (
    <section className="card p-5 sm:p-6">
      {!slot ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[1.0625rem] font-semibold text-slate-900 dark:text-slate-50">Choose a day</h2>
            {pages > 1 && (
              <div className="-mr-2.5 flex gap-1">
                <button type="button" onClick={() => setWeek((w) => w - 1)} disabled={week === 0} className="btn-ghost px-2.5 py-1 text-[0.8125rem] disabled:opacity-40">Earlier</button>
                <button type="button" onClick={() => setWeek((w) => w + 1)} disabled={week >= pages - 1} className="btn-ghost px-2.5 py-1 text-[0.8125rem] disabled:opacity-40">Later</button>
              </div>
            )}
          </div>
          <div role="listbox" aria-label="Days with free times" className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
            {shown.map((d) => {
              const on = d.date === date;
              return (
                <button
                  key={d.date}
                  type="button"
                  role="option"
                  aria-selected={on}
                  onClick={() => setDate(d.date)}
                  className={`flex flex-col items-center rounded-xl border py-2.5 transition-colors ${on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 text-slate-800 hover:border-brand-400 dark:border-slate-700 dark:text-slate-200"}`}
                >
                  <span className={`text-[0.75rem] ${on ? "text-white/80" : "text-slate-500"}`}>{dayLabel(d.date, { weekday: "short" })}</span>
                  <span className="num text-[1.25rem] font-semibold leading-tight">{dayLabel(d.date, { day: "numeric" })}</span>
                  <span className={`text-[0.75rem] ${on ? "text-white/80" : "text-slate-500"}`}>{dayLabel(d.date, { month: "short" })}</span>
                </button>
              );
            })}
          </div>

          <h3 className="mt-5 text-[0.875rem] font-semibold text-slate-900 dark:text-slate-100">{dayLabel(date, { weekday: "long", day: "numeric", month: "long" })}</h3>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {slots.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSlot(s)}
                className="num rounded-lg border border-slate-200 py-2 text-[0.875rem] font-medium text-slate-800 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-brand-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-brand-900/50 dark:hover:text-brand-100"
              >
                {timeLabel(s)}
              </button>
            ))}
          </div>
          <p className="mt-4 text-[0.75rem] text-slate-500">Times are in {tzLabel} time. Each meeting is {durationMins} minutes.</p>
        </>
      ) : (
        <form onSubmit={book}>
          <button type="button" onClick={() => setSlot("")} className="text-[0.8125rem] font-medium text-brand-700 hover:underline dark:text-brand-300">
            Change time
          </button>
          <h2 className="mt-2 text-[1.0625rem] font-semibold text-slate-900 dark:text-slate-50">{longLabel(slot)}</h2>
          <p className="text-[0.8125rem] text-slate-500">{durationMins} minutes, {tzLabel} time</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="bk-name" className="mb-1.5 block text-[0.8125rem] font-medium text-slate-700 dark:text-slate-300">Your name</label>
              <input id="bk-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="name" className="input w-full" />
            </div>
            <div>
              <label htmlFor="bk-email" className="mb-1.5 block text-[0.8125rem] font-medium text-slate-700 dark:text-slate-300">Email</label>
              <input id="bk-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={200} autoComplete="email" className="input w-full" />
            </div>
            <div>
              <label htmlFor="bk-phone" className="mb-1.5 block text-[0.8125rem] font-medium text-slate-700 dark:text-slate-300">
                Phone <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <input id="bk-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} autoComplete="tel" className="input w-full" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="bk-notes" className="mb-1.5 block text-[0.8125rem] font-medium text-slate-700 dark:text-slate-300">
                Anything you&apos;d like to talk about? <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <textarea id="bk-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} rows={3} className="input w-full resize-y" />
            </div>
            {/* Left empty by people. Bots fill every field, and those bookings are refused. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor="bk-website">Website</label>
              <input id="bk-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
          </div>

          {error && <p className="alert-error mt-4" role="alert">{error}</p>}
          <button type="submit" disabled={busy} aria-busy={busy} className="btn-primary mt-5 w-full justify-center px-4 py-2.5 text-[0.9375rem] sm:w-auto">
            {busy && <Spinner />}
            {busy ? "Booking…" : "Confirm booking"}
          </button>
        </form>
      )}
    </section>
  );
}
