# Model Tiers and Selection Logic

## Purpose

Meterline groups configured models into three internal tiers: flagship, mid and small. These tiers are product heuristics used by the cost optimizer. They are not independent benchmark rankings or guarantees of equivalent output quality.

## Configured provider categories

The current pricing configuration includes:

| Provider | Configured models |
|---|---|
| OpenAI | GPT-6.3 Astra, GPT-6.2 Sol, GPT-6 Luna, GPT-4o, GPT-4o mini |
| Anthropic | Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Claude Haiku 5.5 |
| Google | Gemini 4 Carbon, Gemini 4 Neon, Gemini Helium, Gemini 3.5 Flash-Lite |
| Mistral | Mistral Large 4, Mistral 5 Flash, Mistral 5 Nano |
| DeepSeek | DeepSeek V4 Pro, DeepSeek V4.1 Flash |
| Open-weight via Groq | gpt-oss-120b, gpt-oss-20b |

## Tier definitions

- **Flagship:** Higher-capability option intended for demanding tasks.
- **Mid:** Balanced option intended to balance quality and cost.
- **Small:** Lower-cost option intended for simpler or high-volume tasks.

These labels are internal classifications, not claims that every model in a tier performs equally.

## Task and quality judgement

The cost engine uses task types:
- chat
- classification
- summarisation
- code
- rag
- agentic

It supports three quality preferences:

- **Frontier:** Requires the flagship tier.
- **Good:** Uses a mid-tier minimum for most tasks, with different routing rules.
- **Cheapest:** Uses a small tier for most tasks; agentic workloads have a mid-tier minimum.

The implementation also applies routing heuristics based on task type and quality preference. These are cost-selection rules, not benchmark-based proof of quality equivalence.

## Pricing references

The configured pricing records link to these provider documentation pages:

- OpenAI: https://developers.openai.com/api/docs/pricing
- Anthropic: https://platform.claude.com/docs/en/about-claude/pricing
- Google: https://ai.google.dev/gemini-api/docs/pricing
- Mistral: https://docs.mistral.ai/inference/pricing
- DeepSeek: https://api-docs.deepseek.com/quick_start/pricing
- Groq: https://console.groq.com/docs/models

The pricing configuration records 2026-12-19 as its check date. The application should be treated as an estimator until each configured model ID and price is independently checked against the provider's current official pricing page.

## Limitations

- Tier labels are internal product assumptions.
- No independent benchmark equivalence is claimed.
- Provider prices and model availability can change.
- Some providers have no batch price configured.
- Cached-input prices are only useful when the provider supports the relevant caching feature.
- Users should verify model quality and current prices before changing production workloads.
