# Meterline Architecture

## Overview

Meterline is a web application that estimates LLM workload costs and identifies possible optimization opportunities. Users can enter workloads manually or describe them in plain English using AI intake.

## Architecture diagram

```text
User
 |
 v
Next.js Frontend
 |                 |
 |                 v
 |            Gemini AI Intake
 |            (Server API Route)
 |                 |
 v                 v
Workload Validation (Zod)
 |
 v
Cost Engine
 |
 v
Optimization Results
 |
 +----> Cost breakdown
 +----> Model recommendations
 +----> Shareable report
```

## Technology stack

- Next.js and React for the web application.
- TypeScript for application logic.
- Tailwind CSS for styling.
- Zod for validating AI intake data.
- Gemini API for plain-English workload extraction.
- Vitest for automated tests.
- Browser localStorage for workload persistence.

## Data flow

1. The user adds workloads manually or through AI intake.
2. AI intake sends the description to a server-side API route.
3. The API validates the input and limits request usage.
4. Validated workload data is processed by the cost engine.
5. The application displays estimated current costs, optimized costs, savings and optimization breakdown.
6. Workloads are persisted locally in the browser.

## Cost and latency controls

The AI intake route applies a character limit, request rate limits, a daily call cap, a timeout and an estimated daily API budget. The API key stays on the server and is not exposed in the frontend.

The current rate limiter and budget tracking use in-memory state. These controls are useful for a single running instance but are not globally reliable across multiple serverless instances or restarts.

## Scaling to 10,000 reports per day

For this scale, I would move rate limiting and budget reservations to shared storage such as Redis or a database. I would use a persistent database for report records, add request monitoring and caching where appropriate, and keep report generation separate from expensive AI calls. I would also add usage alerts and load testing before scaling.

## Important trade-offs

- localStorage keeps the MVP simple but does not sync data between devices.
- In-memory limits avoid extra infrastructure but are not distributed safeguards.
- Cost recommendations use configurable heuristics, not guaranteed benchmark equivalence.
- AI intake makes workload entry easier but manual entry remains available.
- The displayed savings are estimates based on assumptions, not guaranteed savings.
