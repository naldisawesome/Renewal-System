import { describe, it, expect } from "vitest";
import { cleanTeams, isTeam, managesAdviser, pickTeam, teamList } from "../teams";
import { navFor } from "@/components/Sidebar";
import { updateUserSchema } from "../validation";

describe("teams", () => {
  it("keeps only real team names, once each, in order", () => {
    expect(cleanTeams(["COMMERCIAL", "DOMESTIC", "COMMERCIAL", "SALES"])).toEqual(["DOMESTIC", "COMMERCIAL"]);
    expect(cleanTeams(undefined)).toEqual([]);
    expect(isTeam("DOMESTIC")).toBe(true);
    expect(isTeam("domestic")).toBe(false);
  });

  it("shows a manager only a team they manage", () => {
    expect(pickTeam(["DOMESTIC"], "COMMERCIAL")).toBe("DOMESTIC");
    expect(pickTeam(["DOMESTIC", "COMMERCIAL"], "COMMERCIAL")).toBe("COMMERCIAL");
    expect(pickTeam(["COMMERCIAL"], undefined)).toBe("COMMERCIAL");
    expect(pickTeam([], "DOMESTIC")).toBeNull();
  });

  it("lets a manager see an adviser when they share a team, including advisers in both", () => {
    expect(managesAdviser(["DOMESTIC"], ["DOMESTIC", "COMMERCIAL"])).toBe(true);
    expect(managesAdviser(["COMMERCIAL"], ["DOMESTIC"])).toBe(false);
    expect(managesAdviser([], ["DOMESTIC"])).toBe(false);
  });

  it("names teams in plain words", () => {
    expect(teamList(["COMMERCIAL", "DOMESTIC"])).toBe("Domestic and Commercial");
    expect(teamList([])).toBe("No team");
  });

  it("gives a Manager only My team in the menu", () => {
    expect(navFor("MANAGER").map((i) => i.href)).toEqual(["/team"]);
  });

  it("accepts teams on the Edit user form and rejects anything else", () => {
    expect(updateUserSchema.safeParse({ role: "MANAGER", managesTeams: ["DOMESTIC"] }).success).toBe(true);
    expect(updateUserSchema.safeParse({ role: "ADVISER", teams: ["DOMESTIC", "COMMERCIAL"] }).success).toBe(true);
    expect(updateUserSchema.safeParse({ role: "ADVISER", teams: ["SALES"] }).success).toBe(false);
  });
});
