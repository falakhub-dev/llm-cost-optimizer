import { describe, it, expect } from "vitest";
import { parseIntake } from "./intakeSchema";

const validLine = {
  modelId: "gpt-4o",
  requestsPerMonth: 40000,
  inputTokens: 1500,
  outputTokens: 300,
  task: "chat",
  quality: "good",
  cachedPrefixShare: 0.6,
  batchableShare: 0,
  inferred: ["inputTokens", "outputTokens"],
};

describe("intake validation", () => {
  it("accepts valid JSON, including one wrapped in markdown fences", () => {
    const raw = "```json\n" + JSON.stringify({ lines: [validLine] }) + "\n```";
    const r = parseIntake(raw);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.lines[0].inferred).toContain("inputTokens");
  });

  it("rejects output that is not JSON instead of throwing", () => {
    const r = parseIntake("Sure! Here is your workload: about 40k chats");
    expect(r.ok).toBe(false);
  });

  it("rejects unknown models and out-of-range values", () => {
    const bad = { lines: [{ ...validLine, modelId: "gpt-99", cachedPrefixShare: 1.5 }] };
    const r = parseIntake(JSON.stringify(bad));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("lines.0");
  });
});