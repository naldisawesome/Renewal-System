"use client";

import { useEffect } from "react";
import { HEARTBEAT_MS } from "@/lib/presence";

/**
 * Tells the server once a minute that the system is open, and whether the person clicked, typed or scrolled since
 * the last time. Nothing is shown. Stops after a sign-out (401).
 */
export default function PresenceBeat() {
  useEffect(() => {
    let interacted = true; // opening a page counts as activity
    let stopped = false;
    const mark = () => { interacted = true; };
    const events = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove"] as const;
    let lastMove = 0;
    const onMove = () => { const n = Date.now(); if (n - lastMove > 5000) { lastMove = n; mark(); } };
    events.forEach((e) => window.addEventListener(e, e === "mousemove" ? onMove : mark, { passive: true }));

    const beat = async () => {
      if (stopped) return;
      const active = interacted;
      interacted = false;
      try {
        const res = await fetch("/api/presence", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active }), keepalive: true });
        if (res.status === 401) stopped = true;
      } catch {
        interacted = interacted || active; // try again next minute
      }
    };
    beat();
    const timer = setInterval(beat, HEARTBEAT_MS);
    const onVisible = () => { if (document.visibilityState === "visible") { mark(); beat(); } };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      events.forEach((e) => window.removeEventListener(e, e === "mousemove" ? onMove : mark));
    };
  }, []);
  return null;
}
