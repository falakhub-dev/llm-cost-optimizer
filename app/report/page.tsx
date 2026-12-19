
import type { Metadata } from "next";
import { headers } from "next/headers";
import ReportContentPage from "./report-content";

type Props = {
  searchParams: Promise<{
    data?: string;
  }>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { data } = await searchParams;

  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";

  const protocol =
    requestHeaders.get("x-forwarded-proto") ?? "https";

  const origin = `${protocol}://${host}`;

  const imageUrl = data
    ? `${origin}/api/og?data=${encodeURIComponent(data)}`
    : `${origin}/api/og`;

  return {
    title: "LLM Cost Optimization Report | Meterline",
    description:
      "View an estimated LLM API cost analysis and discover potential AI workload savings with Meterline.",
    openGraph: {
      title: "LLM Cost Optimization Report",
      description:
        "See your estimated AI API costs and optimization opportunities.",
      type: "website",
      siteName: "Meterline",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: "Meterline LLM Cost Optimization Report",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "LLM Cost Optimization Report | Meterline",
      description:
        "Explore estimated AI API cost savings with Meterline.",
      images: [imageUrl],
    },
  };
}

export default function ReportPage() {
  return <ReportContentPage />;
}
