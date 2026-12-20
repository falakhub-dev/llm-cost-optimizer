
import { describe, it, expect } from "vitest";
import {
  analyzeLine,
  analyzeWorkload,
  costPerRequest,
  type WorkloadLine,
} from "./costEngine";
import { getModel } from "./pricing";

const base: WorkloadLine = {
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 1_000_000,
  inputTokens: 1000,
  outputTokens: 500,
  task: "chat",
  quality: "good",
  cachedPrefixShare: 0,
  batchableShare: 0,
};

describe("cost engine", () => {
  it("computes current monthly cost from per-token prices", () => {
    // 1000*$8/1M + 500*$40/1M = $0.028 per request.
    expect(analyzeLine(base).currentMonthly).toBeCloseTo(28000, 2);
  });

  it("never swaps the model when quality must stay frontier", () => {
    const r = analyzeLine({
      ...base,
      quality: "frontier",
    });

    expect(r.recommendedModelId).toBe("gpt-6.3-astra");
    expect(r.levers.downgrade).toBe(0);
  });

  it("downgrades good-enough classification to a small-tier model", () => {
    const r = analyzeLine({
      ...base,
      task: "classification",
    });

    expect(getModel(r.recommendedModelId)?.tier).toBe("small");
    expect(r.levers.downgrade).toBeGreaterThan(0);
  });

  it("does not double count: lever savings add up exactly to total savings", () => {
    const r = analyzeLine({
      ...base,
      cachedPrefixShare: 0.5,
      batchableShare: 0.3,
    });

    const sum = Object.values(r.levers).reduce(
      (a, b) => a + b,
      0,
    );

    expect(sum).toBeCloseTo(
      r.currentMonthly - r.optimizedMonthly,
      6,
    );

    Object.values(r.levers).forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(0);
    });

    expect(r.optimizedMonthly).toBeLessThan(r.currentMonthly);
  });

  it("applies caching to the recommended model, not the replaced one", () => {
    const line: WorkloadLine = {
      ...base,
      task: "classification",
      quality: "cheapest",
      cachedPrefixShare: 0.8,
    };

    const r = analyzeLine(line);
    const cur = getModel(line.modelId)!;

    const naive =
      line.requestsPerMonth *
      (costPerRequest(
        cur,
        1000,
        500,
        0.8,
        { cache: false, batchShare: 0 },
      ) -
        costPerRequest(
          cur,
          1000,
          500,
          0.8,
          { cache: true, batchShare: 0 },
        ));

    expect(r.levers.caching).toBeLessThan(naive);
  });

  it("reports no downgrade savings when the selected model is already the cheapest eligible option", () => {
    const r = analyzeLine({
      ...base,
      modelId: "mistral-5-nano",
      task: "classification",
      quality: "cheapest",
    });

    expect(r.recommendedModelId).toBe("mistral-5-nano");
    expect(r.levers.downgrade).toBe(0);
    expect(r.levers.routing).toBe(0);
    expect(r.levers.caching).toBe(0);
    expect(r.levers.batch).toBe(0);
  });

  it("does not apply unverified Groq cache or batch discounts", () => {
    const r = analyzeLine({
      ...base,
      modelId: "groq-gpt-oss-120b",
      quality: "frontier",
      cachedPrefixShare: 1,
      batchableShare: 1,
    });

    expect(r.levers.caching).toBe(0);
    expect(r.levers.batch).toBe(0);
  });

  it("ignores batch savings when the provider has no batch price", () => {
    const r = analyzeLine({
      ...base,
      modelId: "deepseek-v4-pro",
      quality: "frontier",
      batchableShare: 1,
    });

    expect(r.levers.batch).toBe(0);
  });

  it("applies a flat 20% committed discount on the remaining spend", () => {
    const r = analyzeLine({
      ...base,
      quality: "frontier",
    });

    expect(r.levers.committed).toBeCloseTo(
      r.currentMonthly * 0.2,
      6,
    );

    expect(r.optimizedMonthly).toBeCloseTo(
      r.currentMonthly * 0.8,
      6,
    );
  });

  it("sums multiple lines and flags high-savings workloads", () => {
    const w = analyzeWorkload([
      base,
      {
        ...base,
        task: "classification",
        requestsPerMonth: 200_000,
      },
    ]);

    expect(w.annualSavings).toBeCloseTo(
      w.monthlySavings * 12,
      6,
    );

    expect(w.verdict).toBe("high");
  });
});
