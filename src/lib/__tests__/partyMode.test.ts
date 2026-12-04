import { describe, it, expect, vi } from "vitest";
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { featureByKey } from "../features";
import { flagOn } from "../featureFlags";

describe("party mode", () => {
  it("starts off until the owner switches it on", () => {
    const party = featureByKey("party")!;
    expect(party.defaultOff).toBe(true);
    expect(flagOn(party, undefined)).toBe(false);
    expect(flagOn(party, { enabled: true })).toBe(true);
    expect(flagOn(party, { enabled: false })).toBe(false);
  });

  it("leaves every other feature on until switched off", () => {
    const board = featureByKey("board")!;
    expect(flagOn(board, undefined)).toBe(true);
    expect(flagOn(board, { enabled: false })).toBe(false);
  });
});
