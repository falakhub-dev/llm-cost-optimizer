cat > lib/costEngine.ts << 'EOF'
import { MODELS, getModel, type ModelPrice, type Tier } from "./pricing";

export type TaskType = "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic";
export type Quality = "frontier" | "good" | "cheapest";

export interface WorkloadLine {
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number; // avg per request
  outputTokens: number; // avg per request
  task: TaskType;
  quality: Quality;
  cachedPrefixShare: number; // 0..1 of input that is a repeated prefix
  batchableShare: number; // 0..1 of requests that can wait up to 24h
}

export interface LeverBreakdown {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  committed: number;
}

export interface ModelOption {
  modelId: string;
  label: string;
  tier: Tier;
  monthlyCost: number;
  savingsVsCurrent: number;
}

export interface LineResult {
  currentModelId: string;
  recommendedModelId: string;
  routedModelId: string | null;
  routedShare: number;
  currentMonthly: number;
  optimizedMonthly: number;
  levers: LeverBreakdown;
  topOptions: ModelOption[];
  reason: string;
}

export interface WorkloadResult {
  lines: LineResult[];
  currentMonthly: number;
  optimizedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  levers: LeverBreakdown;
  verdict: "high" | "medium" | "low";
}

/** Meterline committed-capacity discount: flat 20% off list price (assumption from the brief). */
export const COMMITTED_DISCOUNT = 0.2;

const TIER_RANK: Record<Tier, number> = { small: 1, mid: 2, flagship: 3 };

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));

/**
 * Minimum tier a model needs for a task at a given quality bar.
 * "frontier" never swaps models (handled in analyzeLine).
 * Judgment calls are documented in MODEL_TIERS.md.
 */
export function minTierRank(task: TaskType, quality: Quality): number {
  if (quality === "frontier") return TIER_RANK.flagship;
  if (quality === "cheapest") return task === "agentic" ? TIER_RANK.mid : TIER_RANK.small;
  // "good enough is fine"
  return task === "classification" || task === "summarisation" ? TIER_RANK.small : TIER_RANK.mid;
}

/** Assumed share of "easy" requests that can go to a small model (only for "good enough"). */
export function routingShare(task: TaskType, quality: Quality): number {
  if (quality !== "good" || task === "classification") return 0;
  return task === "code" || task === "agentic" ? 0.2 : 0.3;
}

interface CostOptions {
  cache: boolean;
  batchShare: number;
}

/** USD cost of ONE request on one model. Batch+cache stacks conservatively. */
export function costPerRequest(
  m: ModelPrice,
  inputTokens: number,
  outputTokens: number,
  prefixShare: number,
  opts: CostOptions,
): number {
  const cachedTok = opts.cache ? inputTokens * clamp01(prefixShare) : 0;
  const freshTok = inputTokens - cachedTok;
  const standard = (freshTok * m.input + cachedTok * m.cachedInput + outputTokens * m.output) / 1e6;

  if (opts.batchShare <= 0 || m.batchInput === null || m.batchOutput === null) return standard;

  const cachedBatchPrice = Math.min(m.cachedInput, m.batchInput);
  const batch =
    (freshTok * m.batchInput + cachedTok * cachedBatchPrice + outputTokens * m.batchOutput) / 1e6;
  return (1 - opts.batchShare) * standard + opts.batchShare * batch;
}

interface Portion {
  model: ModelPrice;
  share: number;
}

function monthlyCost(portions: Portion[], line: WorkloadLine, opts: CostOptions): number {
  const perRequest = portions.reduce(
    (sum, p) =>
      sum + p.share * costPerRequest(p.model, line.inputTokens, line.outputTokens, line.cachedPrefixShare, opts),
    0,
  );
  return perRequest * line.requestsPerMonth;
}

export function analyzeLine(input: WorkloadLine): LineResult {
  const cur = getModel(input.modelId);
  if (!cur) throw new Error(`Unknown model: ${input.modelId}`);

  const line: WorkloadLine = {
    ...input,
    requestsPerMonth: Math.max(0, input.requestsPerMonth),
    inputTokens: Math.max(0, input.inputTokens),
    outputTokens: Math.max(0, input.outputTokens),
    cachedPrefixShare: clamp01(input.cachedPrefixShare),
    batchableShare: clamp01(input.batchableShare),
  };

  const std = (m: ModelPrice) => monthlyCost([{ model: m, share: 1 }], line, { cache: false, batchShare: 0 });
  const byCost = (a: ModelPrice, b: ModelPrice) => std(a) - std(b);

  // Lever 0: today's cost (assumes no caching or batch is used today)
  const c0 = std(cur);

  // Lever 1: downgrade (never for "frontier"; never recommends something costlier)
  const eligible =
    line.quality === "frontier"
      ? []
      : MODELS.filter((m) => TIER_RANK[m.tier] >= minTierRank(line.task, line.quality));
  const cheapest = [...eligible].sort(byCost)[0];
  const rec = cheapest && std(cheapest) < c0 ? cheapest : cur;
  const c1 = std(rec);

  // Lever 2: routing easy traffic to the cheapest small model
  const r = routingShare(line.task, line.quality);
  const smallest = MODELS.filter((m) => m.tier === "small").sort(byCost)[0];
  const routed = r > 0 && smallest && smallest.id !== rec.id && std(smallest) < c1 ? smallest : null;
  const portions: Portion[] = routed
    ? [
        { model: rec, share: 1 - r },
        { model: routed, share: r },
      ]
    : [{ model: rec, share: 1 }];
  const c2 = monthlyCost(portions, line, { cache: false, batchShare: 0 });

  // Lever 3: caching, on the models we now recommend (not on the old one)
  const c3 = monthlyCost(portions, line, { cache: true, batchShare: 0 });

  // Lever 4: batch pricing on the batchable share
  const c4 = monthlyCost(portions, line, { cache: true, batchShare: line.batchableShare });

  // Lever 5: Meterline committed capacity, flat 20% on what is left
  const c5 = c4 * (1 - COMMITTED_DISCOUNT);

  const optionPool =
    line.quality === "frontier" ? MODELS.filter((m) => m.tier === "flagship") : eligible;
  const topOptions: ModelOption[] = [...optionPool]
    .sort(byCost)
    .slice(0, 3)
    .map((m) => ({
      modelId: m.id,
      label: m.label,
      tier: m.tier,
      monthlyCost: std(m),
      savingsVsCurrent: c0 - std(m),
    }));

  let reason: string;
  if (rec.id !== cur.id) {
    const pct = c0 > 0 ? Math.round((1 - c1 / c0) * 100) : 0;
    reason = `${cur.label} is more than this ${line.task} workload needs at "${line.quality}" quality; ${rec.label} (${rec.tier} tier) costs ${pct}% less.`;
  } else if (line.quality === "frontier") {
    reason = `You need frontier quality, so your model stays; savings come from caching, batch and committed pricing.`;
  } else {
    reason = `${cur.label} is already the cheapest option that meets your quality bar; savings come from caching, batch and committed pricing.`;
  }

  return {
    currentModelId: cur.id,
    recommendedModelId: rec.id,
    routedModelId: routed ? routed.id : null,
    routedShare: routed ? r : 0,
    currentMonthly: c0,
    optimizedMonthly: c5,
    levers: {
      downgrade: c0 - c1,
      routing: c1 - c2,
      caching: c2 - c3,
      batch: c3 - c4,
      committed: c4 - c5,
    },
    topOptions,
    reason,
  };
}

export function analyzeWorkload(lines: WorkloadLine[]): WorkloadResult {
  const results = lines.map(analyzeLine);
  const sum = (f: (r: LineResult) => number) => results.reduce((s, r) => s + f(r), 0);
  const currentMonthly = sum((r) => r.currentMonthly);
  const optimizedMonthly = sum((r) => r.optimizedMonthly);
  const monthlySavings = currentMonthly - optimizedMonthly;
  return {
    lines: results,
    currentMonthly,
    optimizedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    levers: {
      downgrade: sum((r) => r.levers.downgrade),
      routing: sum((r) => r.levers.routing),
      caching: sum((r) => r.levers.caching),
      batch: sum((r) => r.levers.batch),
      committed: sum((r) => r.levers.committed),
    },
    verdict: monthlySavings > 1000 ? "high" : monthlySavings < 50 ? "low" : "medium",
  };
}
EOF