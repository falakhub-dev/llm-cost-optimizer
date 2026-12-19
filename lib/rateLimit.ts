
const WINDOW_MS = 60_000;
const PER_IP_PER_WINDOW = 5;
const DAILY_CALL_CAP = 300;

const hits = new Map<string, number[]>();

let day = "";
let dayCount = 0;
let dailySpend = 0;

const reservations = new Map<string, number>();
let reservationSequence = 0;

export type LimitResult =
  | { ok: true }
  | { ok: false; reason: "rate" | "daily" };

export type BudgetResult =
  | { ok: true; reservationId: string }
  | { ok: false; reason: "daily" };

function resetDayIfNeeded(now: number) {
  const today = new Date(now).toISOString().slice(0, 10);

  if (today !== day) {
    day = today;
    dayCount = 0;
    dailySpend = 0;
    reservations.clear();
  }
}

export function checkLimits(
  ip: string,
  now: number = Date.now(),
): LimitResult {
  resetDayIfNeeded(now);

  if (dayCount >= DAILY_CALL_CAP) {
    return { ok: false, reason: "daily" };
  }

  const recent = (hits.get(ip) ?? []).filter(
    (time) => now - time < WINDOW_MS,
  );

  if (recent.length >= PER_IP_PER_WINDOW) {
    hits.set(ip, recent);
    return { ok: false, reason: "rate" };
  }

  recent.push(now);
  hits.set(ip, recent);
  dayCount += 1;

  return { ok: true };
}

export function reserveDailyBudget(
  estimatedCostUsd: number,
  dailyBudgetUsd: number,
  now: number = Date.now(),
): BudgetResult {
  resetDayIfNeeded(now);

  if (
    !Number.isFinite(estimatedCostUsd) ||
    estimatedCostUsd < 0 ||
    !Number.isFinite(dailyBudgetUsd) ||
    dailyBudgetUsd <= 0
  ) {
    return { ok: false, reason: "daily" };
  }

  const reservedTotal = Array.from(reservations.values()).reduce(
    (total, amount) => total + amount,
    0,
  );

  if (
    dailySpend + reservedTotal + estimatedCostUsd >
    dailyBudgetUsd
  ) {
    return { ok: false, reason: "daily" };
  }

  reservationSequence += 1;
  const reservationId = `reservation-${reservationSequence}`;

  reservations.set(reservationId, estimatedCostUsd);

  return { ok: true, reservationId };
}

export function settleDailyBudget(
  reservationId: string,
  actualCostUsd: number,
) {
  const reserved = reservations.get(reservationId);

  if (reserved === undefined) return;

  reservations.delete(reservationId);

  if (Number.isFinite(actualCostUsd) && actualCostUsd >= 0) {
    dailySpend += actualCostUsd;
  } else {
    // If actual usage is unavailable, retain the conservative estimate.
    dailySpend += reserved;
  }
}

export function releaseDailyBudget(reservationId: string) {
  reservations.delete(reservationId);
}

export function resetLimits() {
  hits.clear();
  reservations.clear();
  day = "";
  dayCount = 0;
  dailySpend = 0;
  reservationSequence = 0;
}
