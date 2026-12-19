const WINDOW_MS = 60_000;
const PER_IP_PER_WINDOW = 5;
const DAILY_CAP = 300; // hard cap on LLM calls per day, per server instance

const hits = new Map<string, number[]>();
let day = "";
let dayCount = 0;

export type LimitResult = { ok: true } | { ok: false; reason: "rate" | "daily" };

export function checkLimits(ip: string, now: number = Date.now()): LimitResult {
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    dayCount = 0;
  }
  if (dayCount >= DAILY_CAP) return { ok: false, reason: "daily" };

  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_IP_PER_WINDOW) {
    hits.set(ip, recent);
    return { ok: false, reason: "rate" };
  }
  recent.push(now);
  hits.set(ip, recent);
  dayCount += 1;
  return { ok: true };
}

export function resetLimits() {
  hits.clear();
  day = "";
  dayCount = 0;
}