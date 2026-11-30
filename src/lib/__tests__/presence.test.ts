import { describe, it, expect, vi } from "vitest";
import { presenceOf } from "../presence";

const now = new Date("2026-12-01T00:00:00Z");
const ago = (min: number) => new Date(now.getTime() - min * 60_000);

describe("who's online", () => {
  it("online when the system is open and used in the last 15 minutes", () => {
    expect(presenceOf(ago(0.5), ago(3), now)).toMatchObject({ state: "online", label: "Online" });
    expect(presenceOf(ago(1), ago(14.9), now).state).toBe("online");
  });
  it("idle when open but untouched for 15 minutes or more", () => {
    expect(presenceOf(ago(1), ago(16), now)).toMatchObject({ state: "idle", detail: "Idle for 16 min" });
    expect(presenceOf(ago(1), ago(95), now).detail).toBe("Idle for 1 h 35 min");
  });
  it("offline when there's been no heartbeat for 3 minutes", () => {
    expect(presenceOf(ago(4), ago(4), now)).toMatchObject({ state: "offline", detail: "Last seen 4 min ago" });
    expect(presenceOf(ago(180), ago(200), now).detail).toBe("Last seen 3 h ago");
    expect(presenceOf(ago(60 * 30), null, now).detail).toBe("Last seen yesterday");
  });
  it("never seen", () => {
    expect(presenceOf(null, null, now)).toMatchObject({ state: "offline", detail: "Not seen yet" });
  });
});

const calls: string[] = [];
let session: any = null;
vi.mock("next-auth", () => ({ getServerSession: async () => session }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => ({ prisma: { $executeRaw: async (sql: TemplateStringsArray) => { calls.push(sql.join("?")); return 1; } } }));

describe("heartbeat", () => {
  it("needs a signed-in person, and only marks activity when there was some", async () => {
    const { POST } = await import("../../app/api/presence/route");
    const send = (body: any) => POST(new Request("http://x", { method: "POST", body: JSON.stringify(body) }));
    expect((await send({ active: true })).status).toBe(401);
    session = { user: { id: "u1" } };
    await send({ active: false });
    await send({ active: true });
    expect(calls[0]).toContain('"lastSeenAt" = NOW()');
    expect(calls[0]).not.toContain("lastActiveAt");
    expect(calls[1]).toContain('"lastActiveAt" = NOW()');
  });
});
