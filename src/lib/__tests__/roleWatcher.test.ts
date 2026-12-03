import { describe, it, expect, vi } from "vitest";
vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
import { homeFor } from "@/components/RoleWatcher";
import { defaultRouteFor } from "../guards";

describe("role changes for someone already signed in", () => {
  it("sends each role to the same home page as signing in does", () => {
    for (const role of ["SUPER_ADMIN", "ADVISER", "UNDERWRITER", "POLICY_SERVICE_ASSOCIATE", "MANAGER"]) {
      expect(homeFor(role)).toBe(defaultRouteFor(role as any));
    }
  });
});
