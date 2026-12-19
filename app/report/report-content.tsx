
"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  analyzeWorkload,
  type WorkloadLine,
  type TaskType,
  type Quality,
} from "@/lib/costEngine";
import { MODELS } from "@/lib/pricing";

const TASKS: TaskType[] = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
];

const QUALITIES: Quality[] = ["frontier", "good", "cheapest"];

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function decodeWorkloads(encoded: string): WorkloadLine[] {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("v" in parsed) ||
    parsed.v !== 1 ||
    !("lines" in parsed) ||
    !Array.isArray(parsed.lines) ||
    parsed.lines.length < 1 ||
    parsed.lines.length > 10
  ) {
    throw new Error("Invalid report data.");
  }

  const valid = parsed.lines.every((line: unknown) => {
    if (typeof line !== "object" || line === null) return false;

    const item = line as Record<string, unknown>;

    return (
      typeof item.modelId === "string" &&
      MODELS.some((model) => model.id === item.modelId) &&
      typeof item.requestsPerMonth === "number" &&
      Number.isFinite(item.requestsPerMonth) &&
      item.requestsPerMonth >= 0 &&
      typeof item.inputTokens === "number" &&
      Number.isFinite(item.inputTokens) &&
      item.inputTokens >= 0 &&
      typeof item.outputTokens === "number" &&
      Number.isFinite(item.outputTokens) &&
      item.outputTokens >= 0 &&
      typeof item.task === "string" &&
      TASKS.includes(item.task as TaskType) &&
      typeof item.quality === "string" &&
      QUALITIES.includes(item.quality as Quality) &&
      typeof item.cachedPrefixShare === "number" &&
      Number.isFinite(item.cachedPrefixShare) &&
      item.cachedPrefixShare >= 0 &&
      item.cachedPrefixShare <= 1 &&
      typeof item.batchableShare === "number" &&
      Number.isFinite(item.batchableShare) &&
      item.batchableShare >= 0 &&
      item.batchableShare <= 1
    );
  });

  if (!valid) {
    throw new Error("Report contains invalid workload details.");
  }

  return parsed.lines as WorkloadLine[];
}

function ReportContent() {
  const searchParams = useSearchParams();
  const encoded = searchParams.get("data");

  const report = useMemo(() => {
    if (!encoded) {
      return { error: "No report data was provided.", result: null };
    }

    try {
      const lines = decodeWorkloads(encoded);

      return {
        error: "",
        result: analyzeWorkload(lines),
      };
    } catch {
      return {
        error: "This report link is invalid or has been modified.",
        result: null,
      };
    }
  }, [encoded]);

  const result = report.result;

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-10 text-slate-100">
      <div className="mx-auto max-w-4xl">
        <header className="mb-10 border-b border-slate-800 pb-5">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            Meterline
          </Link>

          <p className="mt-1 text-xs text-slate-400">
            Shared LLM Cost Analysis
          </p>
        </header>

        {!result ? (
          <div className="rounded-2xl border border-red-900 bg-slate-900 p-6">
            <h1 className="text-xl font-bold">Report unavailable</h1>

            <p className="mt-2 text-sm text-slate-400">
              {report.error}
            </p>

            <Link
              href="/"
              className="mt-5 inline-block rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950"
            >
              Back to Meterline
            </Link>
          </div>
        ) : (
          <>
            <p className="text-sm font-semibold text-emerald-400">
              COST ANALYSIS REPORT
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              LLM Cost Optimization
            </h1>

            <p className="mt-3 text-sm text-slate-400">
              A shared estimate generated with Meterline. No account or
              email information is included in this report.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-900 p-5">
                <p className="text-sm text-slate-400">
                  Current monthly cost
                </p>

                <p className="mt-2 text-2xl font-bold">
                  {money(result.currentMonthly)}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900 p-5">
                <p className="text-sm text-slate-400">
                  Optimized monthly cost
                </p>

                <p className="mt-2 text-2xl font-bold text-emerald-400">
                  {money(result.optimizedMonthly)}
                </p>
              </div>

              <div className="rounded-xl bg-slate-900 p-5">
                <p className="text-sm text-slate-400">
                  Estimated annual savings
                </p>

                <p className="mt-2 text-2xl font-bold text-cyan-400">
                  {money(result.annualSavings)}
                </p>
              </div>
            </div>

            <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-lg font-semibold">
                Savings breakdown
              </h2>

              {Object.entries(result.levers).map(([name, amount]) => (
                <div
                  key={name}
                  className="mt-4 flex justify-between gap-4 border-b border-slate-800 pb-3 text-sm"
                >
                  <span className="capitalize text-slate-300">
                    {name}
                  </span>

                  <span className="font-semibold text-emerald-400">
                    {money(amount)}
                  </span>
                </div>
              ))}
            </section>

            <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-lg font-semibold">
                Recommended models
              </h2>

              {result.lines.map((item, index) => {
                const model = MODELS.find(
                  (m) => m.id === item.recommendedModelId
                );

                return (
                  <div
                    key={index}
                    className="mt-4 rounded-xl bg-slate-950 p-4"
                  >
                    <p className="text-xs text-slate-400">
                      Workload {index + 1}
                    </p>

                    <p className="mt-1 font-semibold">
                      {model?.label ?? item.recommendedModelId}
                    </p>

                    <p className="mt-2 text-sm text-slate-400">
                      {item.reason}
                    </p>
                  </div>
                );
              })}
            </section>

            <p className="mt-6 rounded-xl border border-amber-900 bg-amber-950/30 p-4 text-sm text-amber-200">
              <strong>Disclaimer:</strong> These are estimates based on
              configured model prices and optimization assumptions.
              Actual costs may vary. The 20% committed-capacity discount
              is an assumption, not a guaranteed offer.
            </p>

            <Link
              href="/"
              className="mt-7 inline-block rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Create your own analysis →
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default function ReportContentPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 p-10 text-slate-300">
          Loading report...
        </main>
      }
    >
      <ReportContent />
    </Suspense>
  );
}
