import Link from "next/link";
import { TEAMS, TEAM_LABELS, type TeamKey } from "@/lib/teams";

/**
 * Domestic / Commercial switch above the adviser views. Super Admins also get "Everyone"; a manager only sees the
 * teams they look after (and no switch at all when that's just one).
 */
export default function TeamSwitch({
  base,
  params,
  current,
  teams = TEAMS,
  withEveryone = false,
}: {
  base: string;
  params: Record<string, string | undefined>;
  current: TeamKey | null;
  teams?: readonly TeamKey[];
  withEveryone?: boolean;
}) {
  const options: { key: TeamKey | null; label: string }[] = [
    ...(withEveryone ? [{ key: null, label: "Everyone" }] : []),
    ...teams.map((t) => ({ key: t, label: `${TEAM_LABELS[t]} team` })),
  ];
  if (options.length < 2) return null;
  const href = (key: TeamKey | null) => {
    const usp = new URLSearchParams();
    for (const k of ["month", "from", "to"]) if (params[k]) usp.set(k, params[k]!);
    if (key) usp.set("team", key);
    return `${base}${usp.size ? `?${usp}` : ""}`;
  };
  return (
    <nav aria-label="Team" className="mb-5 flex flex-wrap gap-2">
      {options.map((o) => {
        const on = o.key === current;
        return (
          <Link
            key={o.key ?? "all"}
            href={href(o.key)}
            aria-current={on ? "page" : undefined}
            className={`rounded-full border px-3.5 py-1.5 text-[0.8125rem] no-underline transition-colors ${
              on
                ? "border-brand-600 bg-brand-600 font-medium text-white dark:border-brand-400 dark:bg-brand-400 dark:text-slate-950"
                : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
