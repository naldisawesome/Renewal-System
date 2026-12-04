"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PartyIcon } from "./icons";
import { PARTY_SCENE_HTML } from "./partyScene";

/*
 * Party mode (added 2026-12-04). For special occasions the owner switches "Party mode" on in Feature switches; then
 * everyone gets this button in the top bar. Each person turns the party on or off for themselves. While it's on they
 * get the scene from the Blanket Cover mock-up (minus the bosses): disco ball, dancing kiwis and a kiwi conga line,
 * the flying Blanket carpet with a dancing cactus, and the party badge with the occasion message. Buttons burst
 * into confetti when clicked, and page titles get a 🎉. Their choice is remembered in their browser. When the owner
 * switches the feature off, the button and the scene go away for everyone.
 */

const KEY = "rs-party";
// Blanket navy, Cactus orange, Blanket sage, gold, light navy, Cactus midnight.
export const PARTY_COLOURS = ["#083d77", "#c8693a", "#cbdda9", "#e2b33c", "#7ba0d0", "#13143e"];

function readOn() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
function saveOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* private browsing: the party just won't be remembered */
  }
}
const calm = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** One burst of confetti from the top of the screen, gone after a few seconds. */
export function throwConfetti() {
  if (calm()) return;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:60";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.remove();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = (canvas.width = window.innerWidth * dpr);
  const h = (canvas.height = window.innerHeight * dpr);
  const bits = Array.from({ length: 170 }, () => ({
    x: w * (0.15 + Math.random() * 0.7),
    y: -20 * dpr - Math.random() * h * 0.25,
    vx: (Math.random() - 0.5) * 7 * dpr,
    vy: (2 + Math.random() * 5) * dpr,
    size: (6 + Math.random() * 7) * dpr,
    spin: Math.random() * Math.PI,
    turn: (Math.random() - 0.5) * 0.3,
    colour: PARTY_COLOURS[Math.floor(Math.random() * PARTY_COLOURS.length)],
    round: Math.random() < 0.3,
  }));
  const start = performance.now();
  const frame = (t: number) => {
    const age = t - start;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = age > 2600 ? Math.max(0, 1 - (age - 2600) / 900) : 1;
    for (const b of bits) {
      b.vy += 0.09 * dpr;
      b.vx *= 0.99;
      b.x += b.vx + Math.sin((t + b.spin * 500) / 300) * dpr;
      b.y += b.vy;
      b.spin += b.turn;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spin);
      ctx.fillStyle = b.colour;
      if (b.round) {
        ctx.beginPath();
        ctx.arc(0, 0, b.size / 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2 * Math.abs(Math.cos(b.spin)) + 1);
      }
      ctx.restore();
    }
    if (age < 3500) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const BURST = ["#ff3cac", "#FFD23F", "#4C8EE6", "#7FA84A", "#784ba0"];

/** A little confetti pop where a button was clicked (from the mock-up). */
function popAt(x: number, y: number) {
  if (calm()) return;
  for (let i = 0; i < 26; i++) {
    const c = document.createElement("div");
    c.className = "pm-confetti";
    c.style.left = `${x}px`;
    c.style.top = `${y}px`;
    c.style.background = BURST[i % BURST.length];
    c.style.setProperty("--dx", `${Math.random() * 320 - 160}px`);
    c.style.setProperty("--dy", `${Math.random() * 260 - 60}px`);
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 1700);
  }
}

/** The top-bar button, plus the party scene while this person's party is on. */
export default function PartyMode({ message, dock = false }: { message: string; dock?: boolean }) {
  const [on, setOn] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setOn(readOn());
    setReady(true);
    return () => document.documentElement.classList.remove("rs-party");
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("rs-party", on);
    if (!on) return;
    // 🥝 around the tab title, as in the mock-up.
    const plain = () => document.title.replace(/^🥝 | 🥝$/g, "");
    const dress = () => {
      const t = `🥝 ${plain()} 🥝`;
      if (document.title !== t) document.title = t;
    };
    dress();
    const titleEl = document.querySelector("title");
    const watch = titleEl ? new MutationObserver(dress) : null;
    if (titleEl && watch) watch.observe(titleEl, { childList: true });
    // Buttons burst into confetti; the party badge throws a big burst.
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest("[data-pm-more]")) return throwConfetti();
      if (el?.closest(".btn,.btn-primary,.btn-secondary,.btn-ghost,.btn-danger")) popAt(e.clientX, e.clientY);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      watch?.disconnect();
      document.title = plain();
      document.removeEventListener("click", onClick, true);
    };
  }, [on]);

  const toggle = useCallback(() => {
    setOn((was) => {
      const next = !was;
      saveOn(next);
      if (next) throwConfetti();
      return next;
    });
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        aria-label={on ? "Turn party mode off" : "Turn party mode on"}
        title={on ? "Turn party mode off" : "Party mode"}
        className={`relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
          on
            ? "bg-cactus-50 text-cactus-600 hover:bg-cactus-100 dark:bg-[#33221a] dark:text-[#eaa07a]"
            : dock
              ? "text-slate-300 hover:bg-white/10 hover:text-white"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50"
        }`}
      >
        <PartyIcon size={20} />
      </button>
      {ready &&
        on &&
        createPortal(
          <div
            className="pm-scene no-print"
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: PARTY_SCENE_HTML.replace("__MSG__", esc(message || "KIWI + CACTUS PARTY")) }}
          />,
          document.body
        )}
    </>
  );
}
