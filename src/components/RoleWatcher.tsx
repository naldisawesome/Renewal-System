"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";

// Kept in step with defaultRouteFor in lib/guards.ts (that file is server-only).
export function homeFor(role: string) {
  if (role === "SUPER_ADMIN") return "/admin";
  if (role === "POLICY_SERVICE_ASSOCIATE") return "/admin/renewals";
  if (role === "MANAGER") return "/team";
  return "/workspace";
}

/**
 * Applies account changes to someone who is already signed in (added 2026-12-03). The session is re-checked about
 * once a minute (see Providers). When a Super Admin changes this person's role, they're taken to the home page for
 * the new role with the right menu, without signing out. When the account is suspended or removed, they're taken
 * to the sign-in page.
 */
export default function RoleWatcher() {
  const { data, status } = useSession();
  const seen = useRef<string | null>(null);
  const moving = useRef(false);

  useEffect(() => {
    if (moving.current || status === "loading") return;
    if (status === "unauthenticated") {
      if (seen.current) {
        moving.current = true;
        window.location.assign("/login");
      }
      return;
    }
    const role = (data?.user as { role?: string } | undefined)?.role;
    if (!role) return;
    if (seen.current && seen.current !== role) {
      moving.current = true;
      // A full page load, so the new menu and permissions come from the server.
      window.location.assign(homeFor(role));
      return;
    }
    seen.current = role;
  }, [data, status]);

  return null;
}
