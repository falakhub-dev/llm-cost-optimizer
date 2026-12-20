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
  /** Price for cached input reads. Equal to input when no discount is verified. */
  cachedInput: number;
  /** Batch API prices; null when no batch price is verified. */
  batchInput: number | null;
  batchOutput: number | null;
  sourceUrl: string;
  checked: string;
}

const GOOGLE = "https://ai.google.dev/gemini-api/docs/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const GROQ = "https://console.groq.com/docs/models";
const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";

const CHECKED = "2026-12-19";

export const MODELS: ModelPrice[] = [
  // OpenAI — standard rates, short context where applicable
  { id: "gpt-6.3-astra", label: "GPT-6.3 Astra", provider: "openai", tier: "flagship", input: 8, output: 40, cachedInput: 0.4, batchInput: 4, batchOutput: 20, sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-6.2-sol", label: "GPT-6.2 Sol", provider: "openai", tier: "mid", input: 2, output: 10, cachedInput: 0.1, batchInput: 1, batchOutput: 5, sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-6-luna", label: "GPT-6 Luna", provider: "openai", tier: "small", input: 0.1, output: 0.5, cachedInput: 0.01, batchInput: 0.05, batchOutput: 0.25, sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-4o", label: "GPT-4o (legacy)", provider: "openai", tier: "mid", input: 2.5, output: 10, cachedInput: 1.25, batchInput: 1.25, batchOutput: 5, sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-4o-mini", label: "GPT-4o mini (legacy)", provider: "openai", tier: "small", input: 0.15, output: 0.6, cachedInput: 0.075, batchInput: 0.075, batchOutput: 0.3, sourceUrl: OPENAI, checked: CHECKED },

  // Anthropic — cache read rates and Batch API rates
  { id: "claude-fable-5.2", label: "Claude Fable 5.2", provider: "anthropic", tier: "flagship", input: 8, output: 40, cachedInput: 0.2, batchInput: 4, batchOutput: 20, sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: "claude-opus-5.5", label: "Claude Opus 5.5", provider: "anthropic", tier: "flagship", input: 4, output: 20, cachedInput: 0.2, batchInput: 2, batchOutput: 10, sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: "claude-sonnet-5.5", label: "Claude Sonnet 5.5", provider: "anthropic", tier: "mid", input: 2, output: 10, cachedInput: 0.1, batchInput: 1, batchOutput: 5, sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: "claude-haiku-5.5", label: "Claude Haiku 5.5 (prompts <=100K)", provider: "anthropic", tier: "small", input: 0.1, output: 0.5, cachedInput: 0.01, batchInput: 0.05, batchOutput: 0.25, sourceUrl: ANTHROPIC, checked: CHECKED },

  // Google — Gemini API paid-tier standard rates
  { id: "gemini-4-carbon", label: "Gemini 4 Carbon", provider: "google", tier: "flagship", input: 4, output: 20, cachedInput: 0.2, batchInput: 2, batchOutput: 10, sourceUrl: GOOGLE, checked: CHECKED },
  { id: "gemini-4-neon", label: "Gemini 4 Neon", provider: "google", tier: "mid", input: 3, output: 15, cachedInput: 0.15, batchInput: 1.5, batchOutput: 7.5, sourceUrl: GOOGLE, checked: CHECKED },
  { id: "gemini-helium", label: "Gemini Helium", provider: "google", tier: "mid", input: 1.5, output: 7.5, cachedInput: 0.075, batchInput: 0.75, batchOutput: 3.75, sourceUrl: GOOGLE, checked: CHECKED },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", provider: "google", tier: "small", input: 0.3, output: 2.5, cachedInput: 0.03, batchInput: 0.15, batchOutput: 1.25, sourceUrl: GOOGLE, checked: CHECKED },

  // Mistral — batch prices not included unless verified
  { id: "mistral-large-4", label: "Mistral Large 4", provider: "mistral", tier: "flagship", input: 0.7, output: 2.1, cachedInput: 0.07, batchInput: null, batchOutput: null, sourceUrl: MISTRAL, checked: CHECKED },
  { id: "mistral-5-flash", label: "Mistral 5 Flash", provider: "mistral", tier: "mid", input: 0.21, output: 0.6, cachedInput: 0.025, batchInput: null, batchOutput: null, sourceUrl: MISTRAL, checked: CHECKED },
  { id: "mistral-5-nano", label: "Mistral 5 Nano", provider: "mistral", tier: "small", input: 0.105, output: 0.3, cachedInput: 0.0125, batchInput: null, batchOutput: null, sourceUrl: MISTRAL, checked: CHECKED },

  // DeepSeek — peak rates; off-peak rates are not modelled here
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro (peak)", provider: "deepseek", tier: "flagship", input: 1.32, output: 3.96, cachedInput: 0.044, batchInput: null, batchOutput: null, sourceUrl: DEEPSEEK, checked: CHECKED },
  { id: "deepseek-flash", label: "DeepSeek V4.1 Flash (peak)", provider: "deepseek", tier: "small", input: 0.3, output: 1.2, cachedInput: 0.006, batchInput: null, batchOutput: null, sourceUrl: DEEPSEEK, checked: CHECKED },

  // Open-weight models hosted by Groq.
  // No cached-input or batch discount assumed.
  { id: "groq-gpt-oss-120b", label: "gpt-oss-120b (Groq)", provider: "open-weight", tier: "mid", input: 0.33, output: 0.71, cachedInput: 0.33, batchInput: null, batchOutput: null, sourceUrl: GROQ, checked: CHECKED },
  { id: "groq-gpt-oss-20b", label: "gpt-oss-20b (Groq)", provider: "open-weight", tier: "small", input: 0.17, output: 0.36, cachedInput: 0.17, batchInput: null, batchOutput: null, sourceUrl: GROQ, checked: CHECKED },
];

export const getModel = (id: string) => MODELS.find((m) => m.id === id);