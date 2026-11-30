"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-reads the page every so often (while the tab is visible) so live info like Online stays current. */
export default function LiveRefresh({ everyMs }: { everyMs: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, everyMs);
    return () => clearInterval(t);
  }, [router, everyMs]);
  return null;
}
