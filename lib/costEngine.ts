import { MODELS, getModel, type ModelPrice, type Tier } from "./pricing";

export type TaskType = "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic";
export type Quality = "frontier" | "good" | "cheapest";

export interface WorkloadLine {
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  task: TaskType;
  quality: Quality;
  cachedPrefixShare: number;
  batchableShare: number;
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

/** Assumed flat discount from the assignment brief, not a guaranteed provider rate. */
export const COMMITTED_DISCOUNT = 0.2;

const TIER_RANK: Record<Tier, number> = {
  small: 1,
  mid: 2,
  flagship: 3,
};

const clamp01 = (n: number) =>
  Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));

/**
 * Minimum model tier assumed for a task and quality preference.
 * These are product heuristics, not benchmark-verified quality guarantees.
 */
export function minTierRank(task: TaskType, quality: Quality): number {
  if (quality === "frontier") return TIER_RANK.flagship;

  if (quality === "cheapest") {
    return task === "agentic" ? TIER_RANK.mid : TIER_RANK.small;
  }

  return task === "classification" || task === "summarisation"
    ? TIER_RANK.small
    : TIER_RANK.mid;
}

/** Assumed share of easy requests that can use a small model. */
export function routingShare(task: TaskType, quality: Quality): number {
  if (quality !== "good" || task === "classification") return 0;
  return task === "code" || task === "agentic" ? 0.2 : 0.3;
}

interface CostOptions {
  cache: boolean;
  batchShare: number;
}

/** USD cost of one request. Batch and caching discounts are not double-counted. */
export function costPerRequest(
  m: ModelPrice,
  inputTokens: number,
  outputTokens: number,
  prefixShare: number,
  opts: CostOptions,
): number {
  const cachedTok = opts.cache
    ? inputTokens * clamp01(prefixShare)
    : 0;

  const freshTok = inputTokens - cachedTok;

  const standard =
    (freshTok * m.input +
      cachedTok * m.cachedInput +
      outputTokens * m.output) /
    1e6;

  // No verified batch price means no batch discount.
  if (
    opts.batchShare <= 0 ||
    m.batchInput === null ||
    m.batchOutput === null
  ) {
    return standard;
  }

  const cachedBatchPrice = Math.min(m.cachedInput, m.batchInput);

  const batch =
    (freshTok * m.batchInput +
      cachedTok * cachedBatchPrice +
      outputTokens * m.batchOutput) /
    1e6;

  return (1 - clamp01(opts.batchShare)) * standard +
    clamp01(opts.batchShare) * batch;
}

interface Portion {
  model: ModelPrice;
  share: number;
}

function monthlyCost(
  portions: Portion[],
  line: WorkloadLine,
  opts: CostOptions,
): number {
  const perRequest = portions.reduce(
    (sum, p) =>
      sum +
      p.share *
        costPerRequest(
          p.model,
          line.inputTokens,
          line.outputTokens,
          line.cachedPrefixShare,
          opts,
        ),
    0,
  );

  return perRequest * line.requestsPerMonth;
}

export function analyzeLine(input: WorkloadLine): LineResult {
  const cur = getModel(input.modelId);

  if (!cur) {
    throw new Error(`Unknown model: ${input.modelId}`);
  }

  const line: WorkloadLine = {
    ...input,
    requestsPerMonth: Math.max(0, input.requestsPerMonth),
    inputTokens: Math.max(0, input.inputTokens),
    outputTokens: Math.max(0, input.outputTokens),
    cachedPrefixShare: clamp01(input.cachedPrefixShare),
    batchableShare: clamp01(input.batchableShare),
  };

  const std = (m: ModelPrice) =>
    monthlyCost(
      [{ model: m, share: 1 }],
      line,
      { cache: false, batchShare: 0 },
    );

  const byCost = (a: ModelPrice, b: ModelPrice) =>
    std(a) - std(b);

  // Baseline assumes no caching or batch optimization is active today.
  const c0 = std(cur);

  // Downgrade only within the assumed minimum tier.
  const eligible =
    line.quality === "frontier"
      ? []
      : MODELS.filter(
          (m) => TIER_RANK[m.tier] >= minTierRank(line.task, line.quality),
        );

  const cheapest = [...eligible].sort(byCost)[0];
  const rec =
    cheapest && std(cheapest) < c0
      ? cheapest
      : cur;

  const c1 = std(rec);

  // Routing share is a heuristic assumption, not a measured quality guarantee.
  const r = routingShare(line.task, line.quality);

  const smallest = MODELS
    .filter((m) => m.tier === "small")
    .sort(byCost)[0];

  const routed =
    r > 0 &&
    smallest &&
    smallest.id !== rec.id &&
    std(smallest) < c1
      ? smallest
      : null;

  const portions: Portion[] = routed
    ? [
        { model: rec, share: 1 - r },
        { model: routed, share: r },
      ]
    : [{ model: rec, share: 1 }];

  const c2 = monthlyCost(
    portions,
    line,
    { cache: false, batchShare: 0 },
  );

  const c3 = monthlyCost(
    portions,
    line,
    { cache: true, batchShare: 0 },
  );

  const c4 = monthlyCost(
    portions,
    line,
    { cache: true, batchShare: line.batchableShare },
  );

  // Assignment assumption: flat 20% off the remaining spend.
  const c5 = c4 * (1 - COMMITTED_DISCOUNT);

  const optionPool =
    line.quality === "frontier"
      ? MODELS.filter((m) => m.tier === "flagship")
      : eligible;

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
    const pct =
      c0 > 0
        ? Math.round((1 - c1 / c0) * 100)
        : 0;

    reason =
      `${cur.label} is more than this ${line.task} workload needs ` +
      `at "${line.quality}" quality; ${rec.label} (${rec.tier} tier) ` +
      `costs ${pct}% less based on listed token prices.`;
  } else if (line.quality === "frontier") {
    reason =
      "Your frontier preference keeps the selected model; estimated savings " +
      "come from caching, batch pricing where available, and the assumed committed discount.";
  } else {
    reason =
      `${cur.label} is already the cheapest option found within the assumed ` +
      `quality tier; estimated savings come from applicable optimizations.`;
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

export function analyzeWorkload(
  lines: WorkloadLine[],
): WorkloadResult {
  const results = lines.map(analyzeLine);

  const sum = (f: (r: LineResult) => number) =>
    results.reduce((s, r) => s + f(r), 0);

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
    verdict:
      monthlySavings > 1000
        ? "high"
        : monthlySavings < 50
          ? "low"
          : "medium",
  };
}