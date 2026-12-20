
import { describe, it, expect, beforeEach } from "vitest";
import {
  checkLimits,
  resetLimits,
  reserveDailyBudget,
  settleDailyBudget,
  releaseDailyBudget,
} from "./rateLimit";

describe("rate limiting and daily budget", () => {
  beforeEach(() => resetLimits());

  it("blocks an IP after 5 calls in one minute but not other IPs", () => {
    const t = Date.now();

    for (let i = 0; i < 5; i++) {
      expect(checkLimits("1.1.1.1", t).ok).toBe(true);
    }

    expect(checkLimits("1.1.1.1", t)).toEqual({
      ok: false,
      reason: "rate",
    });

    expect(checkLimits("2.2.2.2", t).ok).toBe(true);
  });

  it("stops everyone once the daily request cap is reached", () => {
    const t = Date.now();

    for (let i = 0; i < 300; i++) {
      checkLimits(`ip-${i}`, t);
    }

    expect(checkLimits("new-ip", t)).toEqual({
      ok: false,
      reason: "daily",
    });
  });

  it("allows a budget reservation within the daily budget", () => {
    const result = reserveDailyBudget(0.2, 1, Date.now());

    expect(result.ok).toBe(true);
  });

  it("blocks reservations that exceed the daily budget", () => {
    const t = Date.now();

    reserveDailyBudget(0.7, 1, t);

    expect(reserveDailyBudget(0.4, 1, t)).toEqual({
      ok: false,
      reason: "daily",
    });
  });

  it("releases a reservation after a failed API request", () => {
    const t = Date.now();

    const reservation = reserveDailyBudget(0.7, 1, t);

    if (reservation.ok) {
      releaseDailyBudget(reservation.reservationId);
    }

    expect(reserveDailyBudget(0.8, 1, t).ok).toBe(true);
  });

  it("settles a reservation using actual cost", () => {
    const t = Date.now();

    const reservation = reserveDailyBudget(0.7, 1, t);

    if (reservation.ok) {
      settleDailyBudget(reservation.reservationId, 0.3);
    }

    expect(reserveDailyBudget(0.7, 1, t).ok).toBe(true);
  });

  it("blocks new reservations after actual daily spending reaches the budget", () => {
    const t = Date.now();

    const reservation = reserveDailyBudget(0.8, 1, t);

    if (reservation.ok) {
      settleDailyBudget(reservation.reservationId, 0.8);
    }

    expect(reserveDailyBudget(0.3, 1, t)).toEqual({
      ok: false,
      reason: "daily",
    });
  });

  it("keeps the reserved estimate when actual usage is unavailable", () => {
    const t = Date.now();

    const reservation = reserveDailyBudget(0.7, 1, t);

    if (reservation.ok) {
      settleDailyBudget(reservation.reservationId, Number.NaN);
    }

    expect(reserveDailyBudget(0.4, 1, t)).toEqual({
      ok: false,
      reason: "daily",
    });
  });

  it("rejects invalid budget values", () => {
    const t = Date.now();

    expect(reserveDailyBudget(-1, 1, t).ok).toBe(false);
    expect(reserveDailyBudget(0.2, 0, t).ok).toBe(false);
    expect(reserveDailyBudget(Number.NaN, 1, t).ok).toBe(false);
  });

  it("resets daily spending on the next UTC day", () => {
    const dayOne = Date.UTC(2026, 11, 20, 12, 0, 0);
    const dayTwo = Date.UTC(2026, 11, 21, 12, 0, 0);

    const reservation = reserveDailyBudget(0.9, 1, dayOne);

    if (reservation.ok) {
      settleDailyBudget(reservation.reservationId, 0.9);
    }

    expect(reserveDailyBudget(0.5, 1, dayTwo).ok).toBe(true);
  });

  it("does not settle the same reservation twice", () => {
    const t = Date.now();

    const reservation = reserveDailyBudget(0.5, 1, t);

    if (reservation.ok) {
      settleDailyBudget(reservation.reservationId, 0.4);
      settleDailyBudget(reservation.reservationId, 0.4);
    }

    expect(reserveDailyBudget(0.6, 1, t).ok).toBe(true);
  });
});
