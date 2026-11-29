import { describe, it, expect, beforeAll } from "vitest";
import { freeSlots, normaliseHours, slugify, zonedTime, zonedDate, icsFor, fillInvite, DEFAULT_INVITE_BODY } from "../booking";
import { readRenewalToken, renewalToken } from "../bookingTokens";

beforeAll(() => { process.env.NEXTAUTH_SECRET = "test-secret"; });

const base = { hours: [{ day: 3, start: "09:00", end: "11:00" }], durationMins: 30, bufferMins: 0, minNoticeHours: 0, maxDaysAhead: 7, timezone: "Pacific/Auckland" };

describe("time zones", () => {
  it("turns NZ wall-clock time into UTC across daylight saving", () => {
    expect(zonedTime("2026-12-02", "09:00", "Pacific/Auckland").toISOString()).toBe("2026-12-01T20:00:00.000Z"); // NZDT +13
    expect(zonedTime("2026-07-01", "09:00", "Pacific/Auckland").toISOString()).toBe("2026-06-30T21:00:00.000Z"); // NZST +12
    expect(zonedTime("2026-12-02", "09:00", "Asia/Manila").toISOString()).toBe("2026-12-02T01:00:00.000Z");
  });
  it("reads the date in the zone", () => {
    expect(zonedDate(new Date("2026-12-01T20:30:00Z"), "Pacific/Auckland")).toBe("2026-12-02");
  });
});

describe("free times", () => {
  const now = new Date("2026-11-30T00:00:00Z"); // Mon 30 Nov 1pm NZ
  it("offers each half hour inside the hours on the right weekday", () => {
    const days = freeSlots(base, [], now);
    expect(days[0].date).toBe("2026-12-02"); // Wednesday
    expect(days[0].slots).toEqual(["2026-12-01T20:00:00.000Z", "2026-12-01T20:30:00.000Z", "2026-12-01T21:00:00.000Z", "2026-12-01T21:30:00.000Z"]);
  });
  it("leaves out booked times and the buffer around them", () => {
    const busy = [{ startsAt: new Date("2026-12-01T20:30:00Z"), endsAt: new Date("2026-12-01T21:00:00Z") }];
    expect(freeSlots(base, busy, now)[0].slots).toEqual(["2026-12-01T20:00:00.000Z", "2026-12-01T21:00:00.000Z", "2026-12-01T21:30:00.000Z"]);
    expect(freeSlots({ ...base, bufferMins: 15 }, busy, now)[0].slots).toEqual(["2026-12-01T21:30:00.000Z"]);
  });
  it("respects minimum notice and how far ahead", () => {
    expect(freeSlots({ ...base, minNoticeHours: 48, maxDaysAhead: 14 }, [], now)[0].date).toBe("2026-12-09");
    expect(freeSlots({ ...base, maxDaysAhead: 1 }, [], now)).toEqual([]);
  });
});

describe("hours and links", () => {
  it("keeps only valid hours", () => {
    expect(normaliseHours([{ day: 1, start: "09:00", end: "17:00" }, { day: 1, start: "10:00", end: "12:00" }, { day: 2, start: "17:00", end: "09:00" }, { day: 9, start: "09:00", end: "10:00" }, "x"])).toEqual([{ day: 1, start: "09:00", end: "17:00" }]);
  });
  it("makes clean link names", () => {
    expect(slugify("  Aroha Ngātā — Cactus ")).toBe("aroha-ngata-cactus");
  });
  it("signs policy links so they can't be changed to another policy", () => {
    const t = renewalToken("ckrenewal123");
    expect(readRenewalToken(t)).toBe("ckrenewal123");
    const other = Buffer.from("ckrenewal999").toString("base64url");
    expect(readRenewalToken(`${other}.${t.split(".")[1]}`)).toBeNull();
    expect(readRenewalToken("rubbish")).toBeNull();
  });
});

describe("invites", () => {
  it("builds a calendar invite", () => {
    const ics = icsFor({ id: "a1", startsAt: new Date("2026-12-01T20:00:00Z"), endsAt: new Date("2026-12-01T20:30:00Z"), title: "Renewal review, Acme; P1" });
    expect(ics).toContain("DTSTART:20261201T200000Z");
    expect(ics).toContain("SUMMARY:Renewal review\\, Acme\; P1");
  });
  it("fills the invitation", () => {
    const t = fillInvite(DEFAULT_INVITE_BODY, { clientName: "Sam", policyNumber: "P1", insurer: "Vero", renewalDate: "14 Dec 2026", bookingLink: "https://x/book/aroha?r=abc", adviserName: "Aroha" });
    expect(t).toContain("Kia ora Sam,");
    expect(t).toContain("https://x/book/aroha?r=abc");
    expect(t).not.toContain("{");
  });
});
