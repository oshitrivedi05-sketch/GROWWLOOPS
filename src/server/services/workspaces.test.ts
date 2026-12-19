import { describe, expect, it } from "vitest";
import { trialDaysLeft, trialWorkspaceValues } from "./workspaces";

const now = new Date("2026-12-18T10:00:00Z");

describe("trialWorkspaceValues", () => {
  it("names the workspace after the user and starts a 7-day trial", () => {
    const values = trialWorkspaceValues({ id: "u1", name: "Mia Chen", email: "mia@acme.com" }, now, "abc123");
    expect(values).toEqual({
      name: "Mia's workspace",
      slug: "mia-abc123",
      ownerId: "u1",
      plan: "trial",
      trialEndsAt: new Date("2026-12-25T10:00:00Z"),
    });
  });

  it("falls back to the email name when there is no name", () => {
    expect(trialWorkspaceValues({ id: "u2", name: " ", email: "sam@x.io" }, now, "z").name).toBe("sam's workspace");
  });
});

describe("trialDaysLeft", () => {
  it("counts whole days and never goes negative", () => {
    expect(trialDaysLeft(new Date("2026-12-25T10:00:00Z"), now)).toBe(7);
    expect(trialDaysLeft(new Date("2026-12-18T11:00:00Z"), now)).toBe(1);
    expect(trialDaysLeft(new Date("2026-12-01T00:00:00Z"), now)).toBe(0);
    expect(trialDaysLeft(null, now)).toBe(0);
  });
});
