# Pricing Sources

All prices are USD per 1M tokens, standard (non-fast) mode, short context. Checked 2026-12-19.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing
- gpt-6.3-astra: in $8 / out $40 / cached $0.40 / batch $4 / $20
- gpt-6.2-sol: in $2 / out $10 / cached $0.10 / batch $1 / $5
- gpt-6-luna: in $0.10 / out $0.50 / cached $0.01 / batch $0.05 / $0.25
- gpt-4o: in $2.50 / out $10 / cached $1.25 / batch $1.25 / $5
- gpt-4o-mini: in $0.15 / out $0.60 / cached $0.075 / batch $0.075 / $0.30

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing
- Claude Fable 5.2: in $8 / out $40 / cache read $0.20 / batch $4 / $20
- Claude Opus 5.5: in $4 / out $20 / cache read $0.20 / batch $2 / $10
- Claude Sonnet 5.5: in $2 / out $10 / cache read $0.10 / batch $1 / $5
- Claude Haiku 5.5 (prompts up to 100K tokens): in $0.10 / out $0.50 / cache read $0.01 / batch $0.05 / $0.25
- Anthropic cache write: 1.25x input (5 min). Batch API: 50% off input and output.

cat >> PRICING_SOURCES.md << 'EOF'

## Google (Gemini API, paid tier, standard)
Source: https://ai.google.dev/gemini-api/docs/pricing
- Gemini 4 Carbon: in $4 / out $20 / cache $0.20 / batch $2 / $10
- Gemini 4 Neon: in $3 / out $15 / cache $0.15 / batch $1.50 / $7.50
- Gemini Helium: in $1.50 / out $7.50 / cache $0.075 / batch $0.75 / $3.75
- Gemini 3.5 Flash-Lite: in $0.30 / out $2.50 / cache $0.03 / batch $0.15 / $1.25
- Note: Gemini 3.8 Flash price changes on 2027-01-01, so it is not included. Gemini 4 cache writes cost 1.25x from 2027-01-12.

## Mistral (standard)
Source: https://docs.mistral.ai/inference/pricing
- Mistral Large 4: in $0.70 / out $2.10 / cached $0.07
- Mistral 5 Flash: in $0.21 / out $0.60 / cached $0.025
- Mistral 5 Nano: in $0.105 / out $0.30 / cached $0.0125
- Batch prices not verified (page has a Batch toggle); treated as unavailable.

## DeepSeek (peak-hour rates)
Source: https://api-docs.deepseek.com/quick_start/pricing
- deepseek-v4-pro: in $1.32 / out $3.96 / cache hit $0.044
- deepseek-flash (V4.1 Flash): in $0.30 / out $1.20 / cache hit $0.006
- Off-peak is 50% of peak. Peak: 01:00-04:00 and 06:00-10:00 UTC, Mon-Fri.

## Open-weight on Groq
Source: https://console.groq.com/docs/models
- openai/gpt-oss-120b: in $0.15 / out $0.60
- openai/gpt-oss-20b: in $0.075 / out $0.30
- Cache (50% off) and Batch (50% off) discounts are from Groq docs as reported by third-party summaries; verify at console.groq.com/docs/batch and /docs/prompt-caching.
EOF