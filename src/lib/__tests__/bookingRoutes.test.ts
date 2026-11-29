import { describe, it, expect, vi, beforeEach } from "vitest";

/** Client bookings: the public booking route and changing an appointment. In-memory store. */
let session: any = null;
vi.mock("next-auth", () => ({ getServerSession: async () => session }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/featureFlags", () => ({ featureOff: async () => null }));
vi.mock("@/lib/rateLimit", () => ({ checkRateLimit: async () => ({ allowed: true, remaining: 5 }), getClientIp: () => "1.2.3.4" }));
vi.mock("@/lib/history", () => ({ logRenewalHistory: async (...a: any[]) => db.history.push(a) }));

const db = vi.hoisted(() => ({ pages: [] as any[], appts: [] as any[], renewals: [] as any[], notes: [] as any[], history: [] as any[] }));
vi.mock("@/lib/prisma", () => {
  const overlaps = (a: any, w: any) =>
    (!w.adviserId || a.adviserId === w.adviserId) &&
    (!w.status || a.status === w.status) &&
    (!w.startsAt?.lt || a.startsAt < w.startsAt.lt) &&
    (!w.endsAt?.gt || a.endsAt > w.endsAt.gt);
  const appointment = {
    findMany: async ({ where }: any) => db.appts.filter((a) => overlaps(a, where)),
    findFirst: async ({ where }: any) => db.appts.find((a) => overlaps(a, where)) ?? null,
    findUnique: async ({ where }: any) => db.appts.find((a) => a.id === where.id) ?? null,
    create: async ({ data }: any) => { const a = { id: `a${db.appts.length + 1}`, status: "BOOKED", ...data }; db.appts.push(a); return a; },
    update: async ({ where, data }: any) => Object.assign(db.appts.find((a) => a.id === where.id), data),
  };
  const prisma: any = {
    bookingPage: { findUnique: async ({ where }: any) => db.pages.find((p) => p.slug === where.slug) ?? null },
    appointment,
    renewal: { findUnique: async ({ where }: any) => db.renewals.find((r) => r.id === where.id) ?? null },
    notification: { create: async ({ data }: any) => db.notes.push(data) },
    $transaction: async (fn: any) => fn({ appointment }),
  };
  return { prisma };
});

import { POST } from "../../app/api/book/[slug]/route";
import { PATCH } from "../../app/api/appointments/[id]/route";
import { renewalToken } from "../bookingTokens";
import { freeSlots } from "../booking";

process.env.NEXTAUTH_SECRET = "test-secret";
const book = (body: any, slug = "aroha") => POST(new Request("http://x/api/book/" + slug, { method: "POST", body: JSON.stringify(body) }), { params: { slug } });
const page = () => db.pages[0];
const firstFree = () => {
  const p = page();
  return freeSlots({ hours: p.hours, durationMins: 30, bufferMins: 0, minNoticeHours: 24, maxDaysAhead: 30, timezone: "Pacific/Auckland" }, db.appts.filter((a) => a.status === "BOOKED"))[0].slots[0];
};

beforeEach(() => {
  session = null;
  db.pages = [{ id: "bp1", slug: "aroha", userId: "amy", active: true, title: "Renewal review", durationMins: 30, bufferMins: 0, minNoticeHours: 24, maxDaysAhead: 30, timezone: "Pacific/Auckland", hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, start: "09:00", end: "17:00" })), user: { id: "amy", name: "Amy", email: "amy@x.nz", status: "ACTIVE", deletedAt: null, role: "ADVISER" } }];
  db.appts = [];
  db.renewals = [{ id: "r1", assignedAdviserId: "amy", clientName: "Acme", policyNumber: "P1" }, { id: "r2", assignedAdviserId: "ben", clientName: "Other", policyNumber: "P2" }];
  db.notes = [];
  db.history = [];
});

describe("public booking", () => {
  it("books a free time from a policy link, ties it to the policy and tells the adviser", async () => {
    const start = firstFree();
    const res = await book({ start, name: "Sam Client", email: "sam@client.nz", r: renewalToken("r1") });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ics).toMatch(/^\/api\/appointments\/a1\/ics\?k=/);
    expect(db.appts[0]).toMatchObject({ adviserId: "amy", renewalId: "r1", clientEmail: "sam@client.nz" });
    expect(db.notes[0]).toMatchObject({ userId: "amy", renewalId: "r1" });
    expect(db.history).toHaveLength(1);
  });
  it("won't double-book a time", async () => {
    const start = firstFree();
    await book({ start, name: "Sam", email: "sam@client.nz" });
    const res = await book({ start, name: "Kim", email: "kim@client.nz" });
    expect(res.status).toBe(409);
    expect((await res.json()).days.length).toBeGreaterThan(0);
    expect(db.appts).toHaveLength(1);
  });
  it("refuses times outside the hours or too soon", async () => {
    expect((await book({ start: new Date(Date.now() + 3600000).toISOString(), name: "Sam", email: "sam@client.nz" })).status).toBe(409);
  });
  it("ignores a policy link for someone else's policy, and a forged one", async () => {
    await book({ start: firstFree(), name: "Sam", email: "sam@client.nz", r: renewalToken("r2") });
    expect(db.appts[0].renewalId).toBeNull();
    await book({ start: firstFree(), name: "Kim", email: "kim@client.nz", r: "cjE.forged" });
    expect(db.appts[1].renewalId).toBeNull();
    expect(db.notes).toHaveLength(0);
  });
  it("refuses bots, bad emails and switched-off pages", async () => {
    expect((await book({ start: firstFree(), name: "Bot", email: "b@b.nz", website: "spam.com" })).status).toBe(400);
    expect((await book({ start: firstFree(), name: "Sam", email: "not-an-email" })).status).toBe(400);
    db.pages[0].active = false;
    expect((await book({ start: firstFree(), name: "Sam", email: "sam@client.nz" })).status).toBe(404);
  });
});

describe("changing an appointment", () => {
  const patch = (id: string, status: string) => PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify({ status }) }), { params: { id } });
  beforeEach(() => {
    db.appts = [{ id: "a1", adviserId: "amy", renewalId: "r1", clientName: "Sam", status: "BOOKED", startsAt: new Date(), endsAt: new Date() }];
  });
  it("lets the adviser cancel, and records it on the policy", async () => {
    session = { user: { id: "amy", name: "Amy", role: "ADVISER" } };
    expect((await patch("a1", "CANCELLED")).status).toBe(200);
    expect(db.appts[0]).toMatchObject({ status: "CANCELLED", cancelledBy: "Amy" });
    expect(db.history[0][2]).toContain("cancelled the appointment with Sam");
  });
  it("doesn't let another adviser change it", async () => {
    session = { user: { id: "ben", name: "Ben", role: "ADVISER" } };
    expect((await patch("a1", "COMPLETED")).status).toBe(403);
  });
});
