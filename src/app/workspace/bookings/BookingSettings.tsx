"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/Spinner";
import { DAY_NAMES, DURATIONS, TIMEZONES, type DayHours } from "@/lib/booking";

type Initial = {
  exists: boolean;
  slug: string;
  active: boolean;
  title: string;
  intro: string;
  meetingDetails: string;
  durationMins: number;
  bufferMins: number;
  minNoticeHours: number;
  maxDaysAhead: number;
  timezone: string;
  hours: DayHours[];
};

// Monday first, the way people read a work week.
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function BookingSettings({ initial, baseUrl }: { initial: Initial; baseUrl: string }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const set = <K extends keyof Initial>(k: K, v: Initial[K]) => setF((p) => ({ ...p, [k]: v }));
  const link = `${baseUrl}/book/${f.slug}`;

  const dayOf = (d: number) => f.hours.find((h) => h.day === d);
  const toggleDay = (d: number) =>
    set("hours", dayOf(d) ? f.hours.filter((h) => h.day !== d) : [...f.hours, { day: d, start: "09:00", end: "17:00" }]);
  const setTime = (d: number, k: "start" | "end", v: string) => set("hours", f.hours.map((h) => (h.day === d ? { ...h, [k]: v } : h)));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/bookings/page", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...f, exists: undefined }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error || "That didn't save. Try again." });
    set("slug", data.slug);
    set("exists", true);
    setMsg({ ok: true, text: initial.exists ? "Saved." : "Your booking page is ready." });
    router.refresh();
  }

  const label = "mb-1.5 block text-[0.8125rem] font-medium text-slate-700 dark:text-slate-300";
  const select = "input-sm w-full";

  return (
    <section aria-labelledby="bp" className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="bp" className="text-[0.9375rem] font-semibold text-slate-900 dark:text-slate-100">Your booking page</h2>
          <p className="mt-0.5 text-[0.8125rem] text-slate-500">
            {f.exists ? "What clients see when they open your link." : "Set it up once. Renewal invitations use this link."}
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-[0.8125rem] font-medium text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={f.active} onChange={(e) => set("active", e.target.checked)} className="h-4 w-4 accent-brand-600" />
          Taking bookings
        </label>
      </div>

      <form onSubmit={save} className="mt-5 space-y-6">
        <div>
          <label htmlFor="bp-slug" className={label}>Your link</label>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:ring-2 focus-within:ring-brand-500 dark:border-slate-700 dark:bg-slate-900">
              <span className="shrink-0 border-r border-slate-200 bg-slate-50 px-3 py-2 text-[0.8125rem] text-slate-500 dark:border-slate-700 dark:bg-slate-800">{baseUrl.replace(/^https?:\/\//, "")}/book/</span>
              <input
                id="bp-slug"
                value={f.slug}
                onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                maxLength={40}
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-[0.875rem] outline-none"
              />
            </div>
            {f.exists && (
              <>
                <button
                  type="button"
                  onClick={() => { navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                  className="btn-secondary px-3 py-2 text-[0.8125rem]"
                >
                  {copied ? "Copied" : "Copy link"}
                </button>
                <a href={link} target="_blank" rel="noreferrer" className="btn-ghost px-3 py-2 text-[0.8125rem]">Preview</a>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bp-title" className={label}>Meeting name</label>
            <input id="bp-title" value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={80} required className="input w-full" />
          </div>
          <div>
            <label htmlFor="bp-meet" className={label}>How you&apos;ll meet</label>
            <input id="bp-meet" value={f.meetingDetails} onChange={(e) => set("meetingDetails", e.target.value)} maxLength={500} placeholder="e.g. I'll call you on the number you give" className="input w-full" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="bp-intro" className={label}>A note for clients <span className="font-normal text-slate-500">(optional)</span></label>
            <textarea id="bp-intro" value={f.intro} onChange={(e) => set("intro", e.target.value)} maxLength={1000} rows={2} placeholder="e.g. We'll go through your cover and any changes before your renewal." className="input w-full resize-y" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="bp-dur" className={label}>Length</label>
            <select id="bp-dur" value={f.durationMins} onChange={(e) => set("durationMins", Number(e.target.value))} className={select}>
              {DURATIONS.map((d) => <option key={d} value={d}>{d} minutes</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="bp-buf" className={label}>Gap between</label>
            <select id="bp-buf" value={f.bufferMins} onChange={(e) => set("bufferMins", Number(e.target.value))} className={select}>
              {[0, 5, 10, 15, 30].map((d) => <option key={d} value={d}>{d === 0 ? "None" : `${d} minutes`}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="bp-notice" className={label}>Book at least</label>
            <select id="bp-notice" value={f.minNoticeHours} onChange={(e) => set("minNoticeHours", Number(e.target.value))} className={select}>
              {[[2, "2 hours ahead"], [4, "4 hours ahead"], [24, "1 day ahead"], [48, "2 days ahead"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="bp-ahead" className={label}>Up to</label>
            <select id="bp-ahead" value={f.maxDaysAhead} onChange={(e) => set("maxDaysAhead", Number(e.target.value))} className={select}>
              {[14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days ahead</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="bp-tz" className={label}>Time zone</label>
            <select id="bp-tz" value={f.timezone} onChange={(e) => set("timezone", e.target.value)} className={select}>
              {TIMEZONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </div>

        <fieldset>
          <legend className={label}>When you&apos;re available</legend>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {ORDER.map((d) => {
              const h = dayOf(d);
              return (
                <li key={d} className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-3 px-4 py-2.5">
                  <label className="flex cursor-pointer items-center gap-2 text-[0.875rem] text-slate-800 dark:text-slate-200">
                    <input type="checkbox" checked={!!h} onChange={() => toggleDay(d)} className="h-4 w-4 accent-brand-600" />
                    {DAY_NAMES[d]}
                  </label>
                  {h ? (
                    <div className="flex items-center gap-2">
                      <input type="time" step={900} value={h.start} onChange={(e) => setTime(d, "start", e.target.value)} aria-label={`${DAY_NAMES[d]} from`} className="input-sm w-[8.5rem]" />
                      <span className="text-[0.8125rem] text-slate-500">to</span>
                      <input type="time" step={900} value={h.end} onChange={(e) => setTime(d, "end", e.target.value)} aria-label={`${DAY_NAMES[d]} until`} className="input-sm w-[8.5rem]" />
                    </div>
                  ) : (
                    <span className="text-[0.8125rem] text-slate-400">Not available</span>
                  )}
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div className="flex items-center justify-end gap-3">
          {msg && <p role="status" className={`text-[0.8125rem] ${msg.ok ? "text-brand-700 dark:text-brand-300" : "text-red-600 dark:text-red-400"}`}>{msg.text}</p>}
          <button type="submit" disabled={busy} aria-busy={busy} className="btn-primary px-4 py-2 text-[0.875rem]">
            {busy && <Spinner />}
            {f.exists ? "Save changes" : "Create booking page"}
          </button>
        </div>
      </form>
    </section>
  );
}
