import { describe, it, expect, beforeEach } from "vitest";
import { checkLimits, resetLimits } from "./rateLimit";

describe("rate limiting", () => {
  beforeEach(() => resetLimits());

  it("blocks an IP after 5 calls in one minute but not other IPs", () => {
    const t = Date.now();
    for (let i = 0; i < 5; i++) expect(checkLimits("1.1.1.1", t).ok).toBe(true);
    expect(checkLimits("1.1.1.1", t)).toEqual({ ok: false, reason: "rate" });
    expect(checkLimits("2.2.2.2", t).ok).toBe(true);
  });

  it("stops everyone once the daily cap is reached", () => {
    const t = Date.now();
    for (let i = 0; i < 300; i++) checkLimits(`ip-${i}`, t);
    expect(checkLimits("new-ip", t)).toEqual({ ok: false, reason: "daily" });
  });
});