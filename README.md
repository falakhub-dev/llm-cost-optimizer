
cat > README.md <<'EOF'
# Meterline – LLM Cost Optimizer

Meterline is an LLM workload cost analysis tool that helps estimate monthly API spending and identify potential cost-saving opportunities while considering workload quality requirements.

## Live Demo

https://llm-cost-optimizer-theta.vercel.app/

## Features

- Add and analyze up to 10 AI workloads.
- Describe workloads in plain English using AI-powered intake.
- Manually enter workload details if AI intake is unavailable.
- Compare estimated costs across supported providers and models.
- Explore savings through model downgrade, routing, caching, batching and committed-use assumptions.
- Save workloads locally in the browser.
- Generate and share cost analysis reports.
- View cost breakdowns and estimated savings.

## Supported Providers

- OpenAI
- Anthropic
- Google Gemini
- Mistral
- DeepSeek
- Groq (open-weight models)

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Zod
- Vitest
- Gemini API

## Getting Started

### Requirements

- Node.js
- npm
- Gemini API key for AI-powered intake

### Installation

```bash
git clone https://github.com/falakhub-dev/llm-cost-optimizer.git
cd llm-cost-optimizer
npm install
```

### Environment Variables

Create a `.env.local` file in the project root if you have not already created one.

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_DAILY_BUDGET_USD=1.00
```

Keep your API key private. Never commit `.env.local` to GitHub.

### Run Locally

```bash
npm run dev
```

Open http://localhost:3000.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest tests |

## Cost Estimation

Meterline estimates costs using configured model pricing and workload inputs such as monthly requests, input tokens, output tokens, cached prefix share and batchable request share.

The optimizer explores potential savings through:

- Model downgrade
- Model routing
- Prompt caching
- Batch processing
- Committed-use discount assumptions

Recommendations are heuristic estimates, not guarantees of equivalent model quality or actual provider savings.

The committed-use discount is an assumed 20% optimizer setting, not a guaranteed provider offer.

See [PRICING_SOURCES.md](./PRICING_SOURCES.md) for pricing references and assumptions.

## AI Intake Limits

The AI intake endpoint includes input validation and request limits.

Configured defaults include:

- Maximum input length: 1,000 characters
- Request limit: 5 requests per IP per minute
- Daily request cap: 300
- Default estimated daily API budget: $1.00

Rate-limit and budget tracking currently use in-memory state. Limits are instance-local and are not globally shared across serverless instances.

## Important Notes

- All displayed costs and savings are estimates.
- Provider prices and model availability can change.
- Actual costs may differ from estimates.
- Caching and batch savings depend on provider and model support.
- Validate model recommendations against real workload requirements before production use.

## Author

Built by [Falaknaaz Ansari](https://github.com/falakhub-dev).

GitHub: https://github.com/falakhub-dev/llm-cost-optimizer
EOF

## Decisions and Trade-offs

1. **Manual input alongside AI intake:** AI makes workload entry easier, but manual entry keeps the product usable when AI is unavailable or produces incorrect suggestions.
2. **Local storage for workload persistence:** This avoids requiring user accounts or a database for the prototype, but data does not automatically sync across devices.
3. **Server-side Gemini integration:** Keeping the API key on the server protects the secret from browser exposure, while adding API latency and usage costs.
4. **Heuristic model tiers:** Internal flagship, mid and small tiers simplify comparisons, but they do not guarantee equal quality across providers or tasks.
5. **Estimated savings instead of automatic changes:** Users can review cost scenarios without giving Meterline access to production systems, but they must implement and verify optimizations themselves.

## Screenshots and Demo
### Homepage
![Meterline Homepage](public/screenshots/home.png)

### Workload Form
![Workload Form](public/screenshots/workload-form.png)

### Results
![Cost Analysis](public/screenshots/results-overview.png)

### Shared Report
![Shared Report](public/screenshots/shared-report.png)## Screenshots and Demo

### Homepage
![Meterline Homepage](public/screenshots/home-page.png)

### Results Overview
![Results Overview](public/screenshots/results-overview.png)

### Savings Breakdown
![Savings Breakdown](public/screenshots/savings-breakdown.png)

### Shared Report
![Shared Report](public/screenshots/shared-report.png)

### Demo Video
[Watch Meterline Demo](https://drive.google.com/file/d/18S3VXKLT4okZeDA4UsOoSpdHMvYdawVM/view?usp=sharing)



