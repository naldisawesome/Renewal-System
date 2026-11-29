import { createHmac, timingSafeEqual } from "crypto";

/** Server only: signed links for bookings (uses NEXTAUTH_SECRET). */

// --- signed policy links: /book/<slug>?r=<token> ties a booking to one renewal without storing anything ---
function secret() {
  const s = process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("NEXTAUTH_SECRET is not set");
  return s;
}
const sign = (id: string) => createHmac("sha256", secret()).update(`booking:${id}`).digest("base64url").slice(0, 22);
export const renewalToken = (renewalId: string) => `${Buffer.from(renewalId).toString("base64url")}.${sign(renewalId)}`;
export function readRenewalToken(token: string | null | undefined): string | null {
  if (!token || token.length > 200) return null;
  const [idPart, mac] = token.split(".");
  if (!idPart || !mac) return null;
  const id = Buffer.from(idPart, "base64url").toString();
  const want = Buffer.from(sign(id));
  const got = Buffer.from(mac);
  return want.length === got.length && timingSafeEqual(want, got) ? id : null;
}


/** Key that lets a client download their own appointment's calendar file without signing in. */
export const icsKey = (appointmentId: string) => createHmac("sha256", secret()).update(`ics:${appointmentId}`).digest("base64url").slice(0, 22);
export function icsKeyOk(appointmentId: string, key: string | null) {
  if (!key) return false;
  const want = Buffer.from(icsKey(appointmentId));
  const got = Buffer.from(key);
  return want.length === got.length && timingSafeEqual(want, got);
}
