
import { z } from "zod";
import { getModel } from "./pricing";

const TASKS = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;

const QUALITY = ["frontier", "good", "cheapest"] as const;

export const IntakeLineSchema = z.object({
  modelId: z.string().refine((id) => !!getModel(id), "unknown model id"),
  requestsPerMonth: z.number().int().min(0).max(1_000_000_000),
  inputTokens: z.number().min(0).max(2_000_000),
  outputTokens: z.number().min(0).max(200_000),
  task: z.enum(TASKS),
  quality: z.enum(QUALITY),
  cachedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
  inferred: z.array(z.string()).default([]),
});

export const IntakeSchema = z.object({
  lines: z.array(IntakeLineSchema).min(1).max(10),
});

export type IntakeLine = z.infer<typeof IntakeLineSchema>;

export type IntakeResult =
  | { ok: true; lines: IntakeLine[] }
  | { ok: false; error: string };

/** Parse and validate raw LLM text. Never throws. */
export function parseIntake(raw: string): IntakeResult {
  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  let json: unknown;

  try {
    json = JSON.parse(cleaned);
  } catch {
    return { ok: false, error: "Model output was not valid JSON" };
  }

  // Accept both a direct array and an object containing "lines".
  const normalized = Array.isArray(json) ? { lines: json } : json;

  const result = IntakeSchema.safeParse(normalized);

  if (!result.success) {
    const msg = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");

    return { ok: false, error: msg };
  }

  return {
    ok: true,
    lines: result.data.lines,
  };
}
