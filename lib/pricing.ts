export type Provider = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "open-weight";
export type Tier = "flagship" | "mid" | "small";

export interface ModelPrice {
  id: string;
  label: string;
  provider: Provider;
  tier: Tier;
  /** USD per 1M tokens */
  input: number;
  output: number;
  /** price for cached (repeated prefix) input reads */
  cachedInput: number;
  /** batch API prices; null if the provider has no batch discount for this model */
  batchInput: number | null;
  batchOutput: number | null;
  sourceUrl: string;
  checked: string; // YYYY-MM-DD
}

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const CHECKED = "2026-12-19";

export const MODELS: ModelPrice[] = [
  // OpenAI (standard, short context <=272K)
  { id: "gpt-6.3-astra", label: "GPT-6.3 Astra", provider: "openai", tier: "flagship", input: 8, output: 40, cachedInput: 0.4, batchInput: 4, batchOutput: 20, sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-6.2-sol", label: "GPT-6.2 Sol", provider: "openai", tier: "mid", input: 2, output: 10, cachedInput: 0.1, batchInput: 1, batchOutput: 5, sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-6-luna", label: "GPT-6 Luna", provider: "openai", tier: "small", input: 0.1, output: 0.5, cachedInput: 0.01, batchInput: 0.05, batchOutput: 0.25, sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-4o", label: "GPT-4o (legacy)", provider: "openai", tier: "mid", input: 2.5, output: 10, cachedInput: 1.25, batchInput: 1.25, batchOutput: 5, sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-4o-mini", label: "GPT-4o mini (legacy)", provider: "openai", tier: "small", input: 0.15, output: 0.6, cachedInput: 0.075, batchInput: 0.075, batchOutput: 0.3, sourceUrl: OPENAI, checked: CHECKED },

  // Anthropic (5m cache; hit = cachedInput)
  { id: "claude-fable-5.2", label: "Claude Fable 5.2", provider: "anthropic", tier: "flagship", input: 8, output: 40, cachedInput: 0.2, batchInput: 4, batchOutput: 20, sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: "claude-opus-5.5", label: "Claude Opus 5.5", provider: "anthropic", tier: "flagship", input: 4, output: 20, cachedInput: 0.2, batchInput: 2, batchOutput: 10, sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: "claude-sonnet-5.5", label: "Claude Sonnet 5.5", provider: "anthropic", tier: "mid", input: 2, output: 10, cachedInput: 0.1, batchInput: 1, batchOutput: 5, sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: "claude-haiku-5.5", label: "Claude Haiku 5.5 (prompts <=100K)", provider: "anthropic", tier: "small", input: 0.1, output: 0.5, cachedInput: 0.01, batchInput: 0.05, batchOutput: 0.25, sourceUrl: ANTHROPIC, checked: CHECKED },

  // TODO: Google, Mistral, DeepSeek, open-weight (Groq/Together) — next step
];

export const getModel = (id: string) => MODELS.find((m) => m.id === id);