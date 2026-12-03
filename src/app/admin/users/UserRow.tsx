"use client";

import { createPortal } from "react-dom";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/Spinner";
import { CloseIcon } from "@/components/icons";
import type { Presence } from "@/lib/presence";
import { TEAMS, TEAM_LABELS, cleanTeams, type TeamKey } from "@/lib/teams";

type UserRowData = {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "ADVISER" | "POLICY_SERVICE_ASSOCIATE" | "UNDERWRITER" | "MANAGER";
  teams?: string[];
  managesTeams?: string[];
  status: "PENDING" | "ACTIVE" | "SUSPENDED";
  mustChangePassword: boolean;
  showExtras?: boolean;
  avatarUrl: string | null;
  googleLinkedAt?: Date | string | null;
  createdAt: string | Date;
  _count: { assignedRenewals: number; underwrittenRenewals?: number };
};

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-[#f7f0de] text-[#80600f] dark:bg-[#2d2615] dark:text-[#e2c47c]",
  ACTIVE: "bg-[#e6f2ee] text-[#16685a] dark:bg-[#132a25] dark:text-[#8fd3c2]",
  SUSPENDED: "bg-[#f8e9e6] text-[#a33a2c] dark:bg-[#311c19] dark:text-[#eda499]",
};
const STATUS_LABELS: Record<string, string> = { PENDING: "Waiting for approval", ACTIVE: "Active", SUSPENDED: "Suspended" };
const PRESENCE_DOT: Record<string, string> = { online: "bg-[#1f9d6b]", idle: "bg-[#d99a1e]", offline: "bg-slate-300 dark:bg-slate-600" };
const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADVISER: "Adviser",
  UNDERWRITER: "Underwriter",
  POLICY_SERVICE_ASSOCIATE: "Policy Service Associate",
  MANAGER: "Manager",
};

export default function UserRow({
  user,
  currentUserId,
  presence,
}: {
  presence?: Presence;
  user: UserRowData;
  currentUserId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role);
  const [showExtras, setShowExtras] = useState(!!user.showExtras);
  const [teams, setTeams] = useState<TeamKey[]>(cleanTeams(user.teams ?? []));
  const [manages, setManages] = useState<TeamKey[]>(cleanTeams(user.managesTeams ?? []));

  const canChangeStatus =
    user.role !== "SUPER_ADMIN" && user.status !== "PENDING" && user.id !== currentUserId;
  const canDelete = user.id !== currentUserId;

  function openEdit() {
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setEmail(user.email);
    setRole(user.role);
    setShowExtras(!!user.showExtras);
    setTeams(cleanTeams(user.teams ?? []));
    setManages(cleanTeams(user.managesTeams ?? []));
    setError(null);
    setEditOpen(true);
  }

  function closeEdit() {
    if (loading) return;
    setEditOpen(false);
  }

  async function approve() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/users/${user.id}/approve`, { method: "POST" });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.error || "Couldn't approve this account. Please try again.");
      }
    } catch {
      setError("Couldn't reach the server. Please try again.");
    }
    setLoading(false);
    router.refresh();
  }

  async function toggleStatus() {
    const nextStatus = user.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    if (
      nextStatus === "SUSPENDED" &&
      !confirm(`Suspend ${user.name}? They won't be able to sign in until reactivated.`)
    ) {
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/users/${user.id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not update status.");
      return;
    }
    router.refresh();
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, teams, ...(role === "MANAGER" ? { managesTeams: manages } : {}) }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Could not save changes.");
      return;
    }

    setEditOpen(false);
    router.refresh();
  }

  async function handleDelete() {
    if (
      !confirm(
        `Delete ${user.name}? Any renewals assigned to them will become Not assigned. You can undo this for 24 hours from Recently deleted.`
      )
    ) {
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      alert(data.error || "Could not delete this user.");
      return;
    }
    router.refresh();
  }

  const initial = user.name?.trim()?.[0]?.toUpperCase() || "?";

  return (
    <tr>
      <td>
        <div className="flex items-center gap-3">
          <span className="relative shrink-0">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-[0.8125rem] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {initial}
              </span>
            )}
            {presence && presence.state !== "offline" && (
              <span aria-hidden className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white dark:ring-slate-900 ${PRESENCE_DOT[presence.state]}`} />
            )}
          </span>
          <div className="min-w-0">
            <div className="truncate text-[0.875rem] font-medium text-slate-900 dark:text-slate-100">
              {user.name}
              {user.id === currentUserId && <span className="ml-1.5 font-normal text-slate-500">(you)</span>}
            </div>
            <div className="truncate text-[0.8125rem] text-slate-500">
              {user.email}
              {user.googleLinkedAt && <span className="ml-2 text-[0.75rem] text-brand-700 dark:text-brand-300" title="Has signed in with Google">Google</span>}
            </div>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap">{ROLE_LABELS[user.role]}</td>
      <td>
        <TeamChips teams={user.role === "MANAGER" ? user.managesTeams ?? [] : user.teams ?? []} manager={user.role === "MANAGER"} />
      </td>
      <td className="whitespace-nowrap">
        <span className={`badge badge-dot ${STATUS_STYLES[user.status]}`}>{STATUS_LABELS[user.status]}</span>
        {user.mustChangePassword && <span className="ml-2 text-[0.75rem] text-slate-500">Awaiting first sign-in</span>}
      </td>
      <td className="whitespace-nowrap">
        {presence && user.status === "ACTIVE" ? (
          <span title={presence.detail}>
            <span className="flex items-center gap-2 text-[0.875rem] text-slate-900 dark:text-slate-100">
              <span aria-hidden className={`h-2 w-2 rounded-full ${PRESENCE_DOT[presence.state]}`} />
              {presence.label}
            </span>
            {presence.state !== "online" && <span className="block pl-4 text-[0.75rem] text-slate-500">{presence.detail}</span>}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>
      <td className="num text-right">{user._count.assignedRenewals + (user._count.underwrittenRenewals ?? 0)}</td>
      <td className="whitespace-nowrap text-right">
        <div className="flex justify-end gap-1.5">
          {user.status === "PENDING" && (
            <button onClick={approve} disabled={loading} aria-busy={loading} className="btn-primary min-h-[32px] px-3 py-1.5 text-[0.8125rem]">
              {loading && <Spinner />}
              Approve
            </button>
          )}
          <button onClick={openEdit} disabled={loading} className="btn-ghost min-h-[32px] px-3 py-1.5 text-[0.8125rem]">
            Edit
          </button>
        </div>
      {/* The dialog is rendered at the end of the page, not inside this table cell, so the cell's right
          alignment and no-wrap settings can't leak into it. */}
      {editOpen && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center whitespace-normal px-4 text-left">
          <div className="rs-backdrop absolute inset-0 bg-slate-950/40" onClick={closeEdit} />
          <div className="rs-dialog relative w-full rounded-2xl border border-slate-200 bg-white shadow-pop dark:border-slate-800 dark:bg-slate-900 max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[1.125rem] font-semibold leading-tight tracking-[-0.01em] text-slate-900 dark:text-slate-50">Edit user</h2>
              <button
                type="button"
                onClick={closeEdit}
                className="-mr-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100" aria-label="Close">
            <CloseIcon size={18} />
          </button>
            </div>

            {error && (
              <div className="alert-error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={saveEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">First name</label>
                  <input
                    readOnly
                    disabled
                    className="input"
                    value={firstName}
                  />
                </div>
                <div>
                  <label className="label">Last name</label>
                  <input
                    readOnly
                    disabled
                    className="input"
                    value={lastName}
                  />
                </div>
              </div>

              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  readOnly
                  disabled
                  className="input"
                  value={email}
                />
                <p className="mt-1 text-[0.8125rem] text-slate-500">Name and email come from the person&apos;s Google account and can&apos;t be edited here.</p>
              </div>

              <div>
                <label className="label">Role</label>
                <select className="input" value={role} onChange={(e) => setRole(e.target.value as any)}>
                  <option value="ADVISER">Adviser</option>
                  <option value="UNDERWRITER">Underwriter</option>
                  <option value="POLICY_SERVICE_ASSOCIATE">Policy Service Associate</option>
                  <option value="MANAGER">Manager</option>
                  <option value="SUPER_ADMIN">Super Admin</option>
                </select>
              </div>

              {role === "MANAGER" ? (
                <TeamPicker
                  legend="Manages"
                  hint="They'll see these teams' advisers, policies and forecasted sales, view only."
                  value={manages}
                  onChange={setManages}
                />
              ) : role === "ADVISER" ? (
                <TeamPicker
                  legend="Team"
                  hint="An adviser can be in both teams. Their policies show in each team's view."
                  value={teams}
                  onChange={setTeams}
                />
              ) : null}

              <div className="flex gap-2">
                <button type="submit" disabled={loading} className="btn-primary text-sm flex-1">
                  {loading && <Spinner className="mr-1.5" />}
                  Save changes
                </button>
                <button type="button" onClick={closeEdit} disabled={loading} className="btn-secondary text-sm">
                  Cancel
                </button>
              </div>
            </form>

            {/* Suspend/reactivate and delete both live inside the modal
                (rather than as row buttons) specifically so neither can be
                misclicked from the users list - each now takes an extra
                click to even reach, plus a confirmation before acting. */}
            {(canChangeStatus || canDelete) && (
              <div className="border-t border-slate-100 dark:border-slate-700 pt-4 space-y-2">
                <p className="mb-2 text-[0.8125rem] font-medium text-slate-600 dark:text-slate-300">Account access</p>
                {canChangeStatus && (
                  <button
                    type="button"
                    onClick={toggleStatus}
                    disabled={loading}
                    className={`w-full ${user.status === "SUSPENDED" ? "btn-secondary" : "btn-secondary !text-[#a33a2c] dark:!text-[#eda499]"}`}
                  >
                    {loading && <Spinner className="mr-1.5" />}
                    {user.status === "SUSPENDED" ? "Reactivate account" : "Suspend account"}
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={loading}
                    className="w-full btn-danger"
                  >
                    {loading && <Spinner className="mr-1.5" />}
                    Delete user
                  </button>
                )}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
      </td>
    </tr>
  );
}

/** The team(s) shown in the Users list. Managers' teams read "Manages …". */
function TeamChips({ teams, manager }: { teams: string[]; manager: boolean }) {
  const list = cleanTeams(teams);
  if (!list.length) return <span className="text-slate-400">—</span>;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {manager && <span className="text-[0.75rem] text-slate-500">Manages</span>}
      {list.map((t) => (
        <span
          key={t}
          className={`badge ${t === "DOMESTIC" ? "bg-[#e8f0fb] text-[#24508f] dark:bg-[#17243a] dark:text-[#9dbdf0]" : "bg-[#f3ecfa] text-[#6a3f99] dark:bg-[#271c33] dark:text-[#c9a8ef]"}`}
        >
          {TEAM_LABELS[t]}
        </span>
      ))}
    </span>
  );
}

/** Two tick boxes, Domestic and Commercial. */
function TeamPicker({ legend, hint, value, onChange }: { legend: string; hint: string; value: TeamKey[]; onChange: (v: TeamKey[]) => void }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex gap-2">
        {TEAMS.map((t) => {
          const on = value.includes(t);
          return (
            <label
              key={t}
              className={`flex min-h-[44px] flex-1 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-[0.875rem] transition-colors ${
                on ? "border-brand-600 bg-brand-50 text-slate-900 dark:border-brand-400 dark:bg-brand-900/40 dark:text-slate-50" : "border-slate-300 text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand-600"
                checked={on}
                onChange={() => onChange(cleanTeams(on ? value.filter((x) => x !== t) : [...value, t]))}
              />
              {TEAM_LABELS[t]}
            </label>
          );
        })}
      </div>
      <p className="mt-1.5 text-[0.8125rem] text-slate-500">{hint}</p>
    </fieldset>
  );
}
