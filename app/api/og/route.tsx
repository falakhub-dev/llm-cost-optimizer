
import { ImageResponse } from "next/og";
import { analyzeWorkload, type WorkloadLine } from "@/lib/costEngine";
import { MODELS } from "@/lib/pricing";

// export const runtime = "edge";

function getReport(data: string) {
  try {
    const base64 = data.replace(/-/g, "+").replace(/_/g, "/");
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
      return null;
    }

    const lines = parsed.lines as WorkloadLine[];

    const valid = lines.every(
      (line) =>
        typeof line.modelId === "string" &&
        MODELS.some((model) => model.id === line.modelId) &&
        Number.isFinite(line.requestsPerMonth) &&
        line.requestsPerMonth >= 0 &&
        Number.isFinite(line.inputTokens) &&
        line.inputTokens >= 0 &&
        Number.isFinite(line.outputTokens) &&
        line.outputTokens >= 0 &&
        Number.isFinite(line.cachedPrefixShare) &&
        line.cachedPrefixShare >= 0 &&
        line.cachedPrefixShare <= 1 &&
        Number.isFinite(line.batchableShare) &&
        line.batchableShare >= 0 &&
        line.batchableShare <= 1
    );

    if (!valid) return null;

    return analyzeWorkload(lines);
  } catch {
    return null;
  }
}

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const data = url.searchParams.get("data");

  const result = data ? getReport(data) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "65px",
          background: "#020617",
          color: "#f8fafc",
          fontFamily: "Arial",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              color: "#22d3ee",
              fontSize: "28px",
              fontWeight: 700,
            }}
          >
            METERLINE
          </div>

          <div
            style={{
              marginTop: "55px",
              fontSize: "54px",
              fontWeight: 700,
              lineHeight: 1.15,
              maxWidth: "1000px",
            }}
          >
            LLM Cost Optimization Report
          </div>

          <div
            style={{
              marginTop: "20px",
              fontSize: "24px",
              color: "#94a3b8",
            }}
          >
            Optimize your AI API spending with Meterline.
          </div>
        </div>

        {result ? (
          <div
            style={{
              display: "flex",
              gap: "22px",
              width: "100%",
            }}
          >
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: "22px",
                borderRadius: "16px",
                background: "#0f172a",
              }}
            >
              <span style={{ fontSize: "19px", color: "#94a3b8" }}>
                Current monthly cost
              </span>

              <span style={{ marginTop: "12px", fontSize: "34px", fontWeight: 700 }}>
                {money(result.currentMonthly)}
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: "22px",
                borderRadius: "16px",
                background: "#0f172a",
              }}
            >
              <span style={{ fontSize: "19px", color: "#94a3b8" }}>
                Optimized monthly cost
              </span>

              <span
                style={{
                  marginTop: "12px",
                  fontSize: "34px",
                  fontWeight: 700,
                  color: "#34d399",
                }}
              >
                {money(result.optimizedMonthly)}
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: "22px",
                borderRadius: "16px",
                background: "#0f172a",
              }}
            >
              <span style={{ fontSize: "19px", color: "#94a3b8" }}>
                Annual savings
              </span>

              <span
                style={{
                  marginTop: "12px",
                  fontSize: "34px",
                  fontWeight: 700,
                  color: "#22d3ee",
                }}
              >
                {money(result.annualSavings)}
              </span>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              fontSize: "28px",
              color: "#94a3b8",
            }}
          >
            Analyze workloads. Find potential savings.
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #334155",
            paddingTop: "20px",
            color: "#64748b",
            fontSize: "18px",
          }}
        >
          <span>LLM Cost Optimizer</span>
          <span>meterline · AI cost intelligence</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}

