
"use client";

import { useEffect, useState } from "react";
import {
  MODELS,
  type Provider,
} from "@/lib/pricing";
import {
  analyzeWorkload,
  type WorkloadLine,
  type WorkloadResult,
  type TaskType,
  type Quality,
} from "@/lib/costEngine";

function encodeWorkloads(lines: WorkloadLine[]) {
  const payload = JSON.stringify({ v: 1, lines });
  const bytes = new TextEncoder().encode(payload);

  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

const STORAGE_KEY = "meterline-workloads";

const providers: { id: Provider; name: string }[] = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google" },
  { id: "mistral", name: "Mistral" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "open-weight", name: "Open-weight / Groq" },
];

function createWorkload(): WorkloadLine {
  return {
    modelId: MODELS[0].id,
    requestsPerMonth: 10000,
    inputTokens: 1000,
    outputTokens: 300,
    task: "chat",
    quality: "good",
    cachedPrefixShare: 0,
    batchableShare: 0,
  };
}

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function Home() {
  // Keep the initial state identical on server and browser.
  const [lines, setLines] = useState<WorkloadLine[]>([
    createWorkload(),
  ]);

  const [isLoaded, setIsLoaded] = useState(false);
  const [result, setResult] = useState<WorkloadResult | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [shareMessage, setShareMessage] = useState("");

  const [description, setDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSuccess, setAiSuccess] = useState("");

  // Restore saved workloads after hydration.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);

        const savedLines = Array.isArray(parsed)
          ? parsed
          : parsed?.v === 1 && Array.isArray(parsed.lines)
            ? parsed.lines
            : null;

        if (
          savedLines &&
          savedLines.length > 0 &&
          savedLines.length <= 10
        ) {
          // Intentional state restoration from browser storage.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setLines(savedLines);
        }
      }
    } catch {
      // Keep the default workload if saved data is invalid.
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save only after the initial storage read is complete.
  useEffect(() => {
    if (!isLoaded) return;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, isLoaded]);

  function clearShareLink() {
    setShareUrl("");
    setShareMessage("");
  }

  function updateLine(
    index: number,
    field: keyof WorkloadLine,
    value: string | number
  ) {
    setLines((current) =>
      current.map((line, i) =>
        i === index ? { ...line, [field]: value } : line
      )
    );

    setResult(null);
    clearShareLink();
  }

  function changeProvider(index: number, provider: Provider) {
    const model = MODELS.find((m) => m.provider === provider);

    if (model) {
      updateLine(index, "modelId", model.id);
    }
  }

  function addWorkload() {
    if (lines.length >= 10) return;

    setLines((current) => [...current, createWorkload()]);
    setResult(null);
    clearShareLink();
  }

  function removeWorkload(index: number) {
    if (lines.length === 1) return;

    setLines((current) => current.filter((_, i) => i !== index));
    setResult(null);
    clearShareLink();
  }

  function calculate() {
    try {
      const calculated = analyzeWorkload(lines);
      setResult(calculated);
      clearShareLink();
    } catch {
      alert("Please check your selected models and workload details.");
    }
  }

  async function handleShareReport() {
    if (!result) return;

    try {
      const encoded = encodeWorkloads(lines);
      const url = `${window.location.origin}/report?data=${encodeURIComponent(encoded)}`;

      setShareUrl(url);

      try {
        await navigator.clipboard.writeText(url);
        setShareMessage("Share link copied successfully!");
      } catch {
        setShareMessage("Copy the share link from the box below.");
      }
    } catch {
      setShareMessage("Unable to create the share link. Please try again.");
    }
  }

  async function handleAIIntake() {
    if (!description.trim()) {
      setAiError("Please describe your AI workload first.");
      return;
    }

    setAiLoading(true);
    setAiError("");
    setAiSuccess("");

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: description }),
      });

      const data: {
        ok: boolean;
        lines?: WorkloadLine[];
        error?: string;
      } = await response.json();

      if (!response.ok || !data.ok || !data.lines?.length) {
        throw new Error(data.error || "Unable to process your description.");
      }

      setLines(data.lines);
      setResult(null);
      clearShareLink();

      setAiSuccess(
        `${data.lines.length} workload(s) successfully filled by AI.`
      );
    } catch (error) {
      setAiError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please fill the form manually."
      );
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Meterline
            </h1>
            <p className="text-xs text-slate-400">
              LLM Cost Optimizer
            </p>
          </div>

          <span className="rounded-full border border-emerald-700 bg-emerald-950 px-3 py-1 text-xs text-emerald-300">
            Workload Analyzer
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <div className="mb-9">
          <p className="mb-2 text-sm font-semibold text-cyan-400">
            CONTROL YOUR AI SPEND
          </p>

          <h2 className="text-3xl font-bold sm:text-4xl">
            Optimize your LLM costs.
          </h2>

          <p className="mt-3 max-w-2xl text-slate-400">
            Add your AI workloads and discover opportunities to
            reduce monthly API spending without ignoring your
            quality requirements.
          </p>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-8 rounded-2xl border border-cyan-900 bg-slate-900 p-5 sm:p-6">
              <div className="mb-4">
                <span className="text-sm font-semibold text-cyan-400">
                  AI-POWERED INTAKE
                </span>

                <h3 className="mt-2 text-xl font-bold">
                  Describe your workload in plain English
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  Tell us which AI model you use, your monthly requests
                  and typical token usage. AI will fill the form for you.
                </p>
              </div>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                placeholder="Example: I use GPT-4o for customer support. Around 40,000 requests per month, 1,500 input tokens and 300 output tokens per request."
                rows={4}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {description.length}/1000 characters
                </span>

                <button
                  onClick={handleAIIntake}
                  disabled={aiLoading || !description.trim()}
                  className="rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {aiLoading ? "Analyzing..." : "✨ Fill with AI"}
                </button>
              </div>

              {aiError && (
                <p className="mt-3 text-sm text-red-400">{aiError}</p>
              )}

              {aiSuccess && (
                <p className="mt-3 text-sm text-emerald-400">
                  {aiSuccess}
                </p>
              )}
            </div>

            <h3 className="text-xl font-semibold">Your workloads</h3>
            <p className="text-sm text-slate-400">
              Add up to 10 different workloads.
            </p>
          </div>

          <button
            onClick={addWorkload}
            disabled={lines.length >= 10}
            className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-500 disabled:opacity-40"
          >
            + Add workload
          </button>
        </div>

        <div className="space-y-5">
          {lines.map((line, index) => {
            const selectedModel = MODELS.find(
              (model) => model.id === line.modelId
            );

            const provider = selectedModel?.provider ?? "openai";

            return (
              <div
                key={index}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6"
              >
                <div className="mb-5 flex items-center justify-between">
                  <h4 className="font-semibold">
                    Workload {index + 1}
                  </h4>

                  <button
                    onClick={() => removeWorkload(index)}
                    disabled={lines.length === 1}
                    className="text-sm text-red-400 hover:text-red-300 disabled:opacity-30"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="text-sm text-slate-300">
                    AI Provider

                    <select
                      value={provider}
                      onChange={(e) =>
                        changeProvider(index, e.target.value as Provider)
                      }
                      className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                    >
                      {providers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-sm text-slate-300">
                    Model

                    <select
                      value={line.modelId}
                      onChange={(e) =>
                        updateLine(index, "modelId", e.target.value)
                      }
                      className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                    >
                      {MODELS.filter((m) => m.provider === provider).map(
                        (m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        )
                      )}
                    </select>
                  </label>

                  <label className="text-sm text-slate-300">
                    Task type

                    <select
                      value={line.task}
                      onChange={(e) =>
                        updateLine(index, "task", e.target.value as TaskType)
                      }
                      className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                    >
                      <option value="chat">Chat</option>
                      <option value="classification">Classification</option>
                      <option value="summarisation">Summarisation</option>
                      <option value="code">Code</option>
                      <option value="rag">RAG</option>
                      <option value="agentic">Agentic</option>
                    </select>
                  </label>

                  <label className="text-sm text-slate-300">
                    Monthly requests

                    <input
                      type="number"
                      min="0"
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "requestsPerMonth",
                          Number(e.target.value)
                        )
                      }
                      className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                    />
                  </label>

                  <label className="text-sm text-slate-300">
                    Average input tokens / request

                    <input
                      type="number"
                      min="0"
                      value={line.inputTokens}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "inputTokens",
                          Number(e.target.value)
                        )
                      }
                      className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                    />
                  </label>

                  <label className="text-sm text-slate-300">
                    Average output tokens / request

                    <input
                      type="number"
                      min="0"
                      value={line.outputTokens}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "outputTokens",
                          Number(e.target.value)
                        )
                      }
                      className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                    />
                  </label>

                  <label className="text-sm text-slate-300">
                    Quality requirement

                    <select
                      value={line.quality}
                      onChange={(e) =>
                        updateLine(index, "quality", e.target.value as Quality)
                      }
                      className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
                    >
                      <option value="frontier">Frontier quality</option>
                      <option value="good">Good enough</option>
                      <option value="cheapest">Cheapest possible</option>
                    </select>
                  </label>

                  <label className="text-sm text-slate-300">
                    Cached prefix share:{" "}
                    {Math.round(line.cachedPrefixShare * 100)}%

                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={line.cachedPrefixShare * 100}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "cachedPrefixShare",
                          Number(e.target.value) / 100
                        )
                      }
                      className="mt-4 w-full accent-cyan-500"
                    />
                  </label>

                  <label className="text-sm text-slate-300">
                    Batchable requests:{" "}
                    {Math.round(line.batchableShare * 100)}%

                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={line.batchableShare * 100}
                      onChange={(e) =>
                        updateLine(
                          index,
                          "batchableShare",
                          Number(e.target.value) / 100
                        )
                      }
                      className="mt-4 w-full accent-cyan-500"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            onClick={calculate}
            className="rounded-lg bg-cyan-500 px-6 py-3 font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Calculate my savings →
          </button>

          <p className="text-xs text-slate-500">
            Your workloads are saved in this browser.
          </p>
        </div>

        {result && (
          <section className="mt-10 rounded-2xl border border-emerald-800 bg-slate-900 p-6">
            <p className="text-sm font-semibold text-emerald-400">
              COST ANALYSIS
            </p>

            <h3 className="mt-2 text-2xl font-bold">
              Your estimated savings
            </h3>

            <div className="mt-5">
              <button
                onClick={handleShareReport}
                className="rounded-lg border border-cyan-600 px-5 py-3 text-sm font-semibold text-cyan-300 hover:bg-cyan-950"
              >
                🔗 Share Report
              </button>

              {shareMessage && (
                <p className="mt-3 text-sm text-emerald-400">
                  {shareMessage}
                </p>
              )}

              {shareUrl && (
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onClick={(e) => e.currentTarget.select()}
                  className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs text-slate-300"
                  aria-label="Shareable report URL"
                />
              )}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-950 p-4">
                <p className="text-sm text-slate-400">
                  Current monthly cost
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {money(result.currentMonthly)}
                </p>
              </div>

              <div className="rounded-xl bg-slate-950 p-4">
                <p className="text-sm text-slate-400">
                  Optimized monthly cost
                </p>
                <p className="mt-2 text-2xl font-bold text-emerald-400">
                  {money(result.optimizedMonthly)}
                </p>
              </div>

              <div className="rounded-xl bg-slate-950 p-4">
                <p className="text-sm text-slate-400">
                  Estimated annual savings
                </p>
                <p className="mt-2 text-2xl font-bold text-cyan-400">
                  {money(result.annualSavings)}
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-slate-800 bg-slate-950 p-5">
              <h4 className="font-semibold">
                Monthly cost comparison
              </h4>

              <p className="mt-1 text-xs text-slate-400">
                Estimated current cost vs optimized cost
              </p>

              {[
                {
                  label: "Current cost",
                  amount: result.currentMonthly,
                  color: "bg-cyan-500",
                },
                {
                  label: "Optimized cost",
                  amount: result.optimizedMonthly,
                  color: "bg-emerald-500",
                },
              ].map((item) => {
                const maxCost = Math.max(
                  result.currentMonthly,
                  result.optimizedMonthly,
                  1
                );

                const percentage = Math.max(
                  (item.amount / maxCost) * 100,
                  1
                );

                return (
                  <div key={item.label} className="mt-5">
                    <div className="mb-2 flex justify-between gap-3 text-sm">
                      <span className="text-slate-300">
                        {item.label}
                      </span>

                      <span className="font-semibold">
                        {money(item.amount)}
                      </span>
                    </div>

                    <div className="h-4 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950 p-5">
              <h4 className="font-semibold">
                Where your savings come from
              </h4>

              <p className="mt-1 text-xs text-slate-400">
                Estimated monthly savings by optimization strategy
              </p>

              {Object.entries(result.levers).map(([name, amount]) => {
                const maxSaving = Math.max(
                  ...Object.values(result.levers),
                  1
                );

                const percentage = Math.max(
                  (amount / maxSaving) * 100,
                  0
                );

                return (
                  <div key={name} className="mt-5">
                    <div className="mb-2 flex justify-between gap-3 text-sm">
                      <span className="capitalize text-slate-300">
                        {name}
                      </span>

                      <span className="font-semibold text-emerald-400">
                        {money(amount)}
                      </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <h4 className="mt-8 font-semibold">
              Savings breakdown
            </h4>

            <div className="mt-3 space-y-3">
              {Object.entries(result.levers).map(([name, amount]) => (
                <div
                  key={name}
                  className="flex justify-between border-b border-slate-800 pb-2 text-sm"
                >
                  <span className="capitalize text-slate-300">
                    {name}
                  </span>

                  <span className="font-semibold text-emerald-400">
                    {money(amount)}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-6 rounded-lg border border-amber-900 bg-amber-950/30 p-4 text-sm text-amber-200">
              <strong>Important:</strong> These figures are estimates based on
              configured model prices and optimization assumptions. Actual costs
              may vary depending on provider pricing, model availability,
              workload quality requirements and usage patterns. The 20%
              committed-capacity discount is an assumption, not a guaranteed offer.
            </p>

            <h4 className="mt-8 font-semibold">
              Recommended models
            </h4>

            {result.lines.map((item, index) => {
              const model = MODELS.find(
                (m) => m.id === item.recommendedModelId
              );

              return (
                <div
                  key={index}
                  className="mt-3 rounded-lg bg-slate-950 p-4"
                >
                  <p className="text-sm text-slate-400">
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
        )}
      </section>
    </main>
  );
}
