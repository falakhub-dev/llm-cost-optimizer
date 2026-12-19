
import { NextRequest, NextResponse } from "next/server";
import { MODELS } from "@/lib/pricing";
import { parseIntake } from "@/lib/intakeSchema";
import {
    checkLimits,
    reserveDailyBudget,
    settleDailyBudget,
    releaseDailyBudget,
} from "@/lib/rateLimit";

const MAX_CHARS = 1000;
const MAX_OUTPUT_TOKENS = 4096;
const MODEL = "gemini-helium";
const TIMEOUT_MS = 12_000;

// Gemini Helium Standard Paid Tier prices, USD per 1 million tokens.
const INPUT_PRICE_PER_MILLION = 1.5;
const OUTPUT_PRICE_PER_MILLION = 7.5;

const DAILY_BUDGET_USD = Number(
    process.env.GEMINI_DAILY_BUDGET_USD ?? "1.00"
);

const SAFETY_MULTIPLIER = 1.2;


function systemPrompt(): string {
    const ids = MODELS.map(
        (model) => `${model.id} (${model.label})`
    ).join("\n");

    return `
You are a workload intake assistant for an LLM cost optimization tool.

Convert the user's plain-English description into a JSON array of workload lines.

Available model IDs:
${ids}

Rules:
- Return only valid JSON. No markdown or explanations.
- Each workload must use a modelId from the available model IDs.
- Use one line per distinct workload or use case.
- Estimate requestsPerMonth, inputTokens and outputTokens as sensible positive integers.
- task MUST be exactly one of these values:
  "chat", "classification", "summarisation", "code", "rag", "agentic".
- quality MUST be exactly one of these values:
  "frontier", "good", "cheapest".
- Do not use any other task or quality values.
- cachedPrefixShare and batchableShare must be numbers between 0 and 1.
- If information is missing, make a reasonable conservative estimate.
- Do not invent model IDs.
- Do not include any extra properties.
- Include inferred as an array of strings explaining important assumptions.

Required JSON shape:
[
  {
    "modelId": "valid-model-id",
    "requestsPerMonth": 10000,
    "inputTokens": 1000,
    "outputTokens": 200,
    "task": "chat",
    "quality": "good",
    "cachedPrefixShare": 0.2,
    "batchableShare": 0,
    "inferred": ["Estimated monthly workload"]
  }
]
`.trim();
}


function clientIp(req: NextRequest): string {
    const forwarded = req.headers.get("x-forwarded-for");

    if (forwarded) {
        return forwarded.split(",")[0].trim();
    }

    return req.headers.get("x-real-ip") ?? "unknown";
}

function fail(
    error: string,
    status: number,
    fallback = false
) {
    return NextResponse.json(
        { ok: false, error, fallback },
        { status }
    );
}

function calculateCost(
    inputTokens: number,
    outputTokens: number
): number {
    return (
        (inputTokens * INPUT_PRICE_PER_MILLION +
            outputTokens * OUTPUT_PRICE_PER_MILLION) /
        1_000_000
    );
}

export async function POST(req: NextRequest) {
    let reservationId: string | null = null;

    try {
        // 1. Validate request body.
        let body: unknown;

        try {
            body = await req.json();
        } catch {
            return fail("Invalid JSON request.", 400);
        }

        if (
            typeof body !== "object" ||
            body === null ||
            !("text" in body) ||
            typeof body.text !== "string"
        ) {
            return fail("Please provide a valid description.", 400);
        }

        const text = body.text.trim();

        if (!text) {
            return fail("Please enter a workload description.", 400);
        }

        if (text.length > MAX_CHARS) {
            return fail(
                `Description must be ${MAX_CHARS} characters or less.`,
                400
            );
        }

        // 2. Apply per-IP and daily request limits.
        const limits = checkLimits(clientIp(req));

        if (!limits.ok) {
            return fail(
                limits.reason === "rate"
                    ? "Too many requests. Please wait a minute and try again."
                    : "Daily AI request limit reached. Please try again tomorrow.",
                429
            );
        }

        // 3. Check API key and budget configuration.
        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return fail(
                "AI intake is not configured. Please use the manual form.",
                503,
                true
            );
        }

        if (
            !Number.isFinite(DAILY_BUDGET_USD) ||
            DAILY_BUDGET_USD <= 0
        ) {
            return fail("AI daily budget is not configured correctly.", 500);
        }

        const contents = [
            {
                role: "user",
                parts: [{ text }],
            },
        ];

        const systemInstruction = {
            parts: [{ text: systemPrompt() }],
        };

        const generationConfig = {
            temperature: 0,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
            responseMimeType: "application/json",
        };

        // 4. Start timeout covering both Gemini requests.
        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            TIMEOUT_MS
        );

        try {
            // 5. Count input tokens before generation.
            const countResponse = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:countTokens?key=${apiKey}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        generateContentRequest: {
                            model: `models/${MODEL}`,
                            contents,
                            systemInstruction,
                            generationConfig,
                        },
                    }),
                    signal: controller.signal,
                }
            );

            if (!countResponse.ok) {
                return fail(
                    "Could not estimate AI usage. Please use the manual form.",
                    502,
                    true
                );
            }

            const countData = await countResponse.json();
            const inputTokens = Number(countData?.totalTokens);

            if (
                !Number.isFinite(inputTokens) ||
                inputTokens < 0
            ) {
                return fail(
                    "Could not estimate AI usage. Please use the manual form.",
                    502,
                    true
                );
            }

            // 6. Reserve estimated maximum spend before generation.
            const estimatedCost =
                calculateCost(inputTokens, MAX_OUTPUT_TOKENS) *
                SAFETY_MULTIPLIER;

            const reservation = reserveDailyBudget(
                estimatedCost,
                DAILY_BUDGET_USD
            );

            if (!reservation.ok) {
                return fail(
                    "Daily AI spending budget reached. Please use the manual form or try again tomorrow.",
                    429,
                    true
                );
            }

            reservationId = reservation.reservationId;

            // 7. Generate structured workload data.
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        systemInstruction,
                        contents,
                        generationConfig,
                    }),
                    signal: controller.signal,
                }
            );

            if (!response.ok) {
                // A failed provider response may have ambiguous billing.
                // Keep the reservation for server errors; release for client errors.
                if (response.status >= 500) {
                    settleDailyBudget(reservationId, Number.NaN);
                } else {
                    releaseDailyBudget(reservationId);
                }

                reservationId = null;

                return fail(
                    "AI service could not process your request. Please try the manual form.",
                    502,
                    true
                );
            }

            const data = await response.json();

            // 8. Settle reservation using actual token usage.
            const usage = data?.usageMetadata;

            const promptTokens = Number(usage?.promptTokenCount);
            const candidateTokens = Number(
                usage?.candidatesTokenCount ?? 0
            );
            const thinkingTokens = Number(
                usage?.thoughtsTokenCount ?? 0
            );

            if (
                usage &&
                Number.isFinite(promptTokens) &&
                Number.isFinite(candidateTokens) &&
                Number.isFinite(thinkingTokens)
            ) {
                const actualCost = calculateCost(
                    promptTokens,
                    candidateTokens + thinkingTokens
                );

                settleDailyBudget(reservationId, actualCost);
            } else {
                // Missing usage data: conservatively keep the reservation.
                settleDailyBudget(reservationId, Number.NaN);
            }

            reservationId = null;

            // 9. Extract generated text.
            const candidate = data?.candidates?.[0];

            if (
                candidate?.finishReason === "MAX_TOKENS" ||
                candidate?.finishReason === "SAFETY"
            ) {
                return fail(
                    "AI response was incomplete. Please try a shorter description or use the manual form.",
                    422,
                    true
                );
            }

            const parts = candidate?.content?.parts ?? [];

            const raw = parts
                .map((part: { text?: string }) => part.text ?? "")
                .join("")
                .trim();

            if (!raw) {
                return fail(
                    "Could not read the AI answer. Please use the manual form.",
                    422,
                    true
                );
            }

            // 10. Validate AI output using the intake schema.
            const parsed = parseIntake(raw);

            //   if (!parsed.ok) {
            //     return fail(
            //       "AI returned an invalid workload format. Please use the manual form.",
            //       422,
            //       true
            //     );
            //   }

            if (!parsed.ok) {
                console.error("Intake validation error:", parsed.error);

                return fail(
                    "AI returned an invalid workload format. Please use the manual form.",
                    422,
                    true
                );
            }

            return NextResponse.json({
                ok: true,
                lines: parsed.lines,
            });
        } finally {
            clearTimeout(timeout);
        }
    } catch (error) {
        // If generation may have reached Gemini, retain the reservation.
        if (reservationId) {
            settleDailyBudget(reservationId, Number.NaN);
            reservationId = null;
        }

        if (
            error instanceof Error &&
            error.name === "AbortError"
        ) {
            return fail(
                "AI request timed out. Please try again or use the manual form.",
                504,
                true
            );
        }

        console.error("AI intake error:", error);

        return fail(
            "Something went wrong with AI intake. Please use the manual form.",
            502,
            true
        );
    }
}
