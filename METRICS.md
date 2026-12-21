# Product Metrics and Measurement Plan

## North Star Metric

**Monthly Workload Analyses Reviewed:** the number of workload analyses per month where a user reviews the generated inputs and examines the cost comparison.

This metric is more meaningful than page views because it measures whether users reach the product's main value. It does not prove that users implemented the suggested savings.

## Three supporting input metrics

1. **Activation rate:** percentage of visitors who complete their first workload analysis.
2. **Analysis completion rate:** percentage of started analyses that reach the results view.
3. **Repeat usage rate:** percentage of users who return and analyze another workload within 30 days.

These metrics help identify whether users understand the product, receive useful results and find a reason to return.

## Instrumentation plan

The current product is an early-stage estimator. Before collecting analytics, event tracking should be added with privacy-conscious defaults. Useful events include page_view, workload_added, ai_intake_submitted, ai_intake_completed, analysis_completed, report_shared and return_visit.

Events should record non-sensitive metadata such as event name, timestamp, anonymous session identifier and feature used. Do not collect API keys, prompts containing private customer information, or raw confidential workload descriptions. Users should receive a clear privacy notice before analytics are enabled.

A simple dashboard can report weekly active users, completed analyses, AI intake success rate, report shares and errors. Funnel analysis should identify where users abandon the workflow.

## Initial targets

For the first 30-day experiment, target 100 qualified visitors, 20 completed analyses, 5 users providing actionable feedback and at least 3 returning users. These are proposed targets, not current product results.

## Pivot and improvement thresholds

If fewer than 20% of qualified visitors complete an analysis after 100 visits, simplify workload entry and improve onboarding. If users complete analyses but repeatedly question the results, prioritize pricing verification, clearer assumptions and calculation explanations. If users find the results useful but do not return, investigate saved workloads, report history and recurring monitoring as possible improvements.

## Measurement limitations

Estimated savings are not verified savings. Meterline should not report money saved in production unless users independently confirm that an optimization was implemented and its actual usage cost was measured.
