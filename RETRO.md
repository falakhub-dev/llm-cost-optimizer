# Project Retrospective

## 1. What was the hardest bug, and how did I debug it?

The hardest bug I faced while building Meterline was a React hydration mismatch. The application was using browser-side state, including localStorage, to persist workload information. However, the server cannot access localStorage. This meant that the content rendered on the server could be different from what the browser rendered during the initial client render. React reported a hydration error because the two outputs did not match.

To fix this, I changed the rendering approach. I made sure the server render and the first client render used the same default state. After the component mounted, I loaded the saved workload data from localStorage inside useEffect. This separated browser-only storage access from the initial rendering process.

After making the change, I checked the application again and ran the available lint, TypeScript and test checks. The issue helped me understand that using a client component does not automatically prevent server-rendering problems. Browser APIs need to be handled carefully when working with Next.js.

It also taught me to investigate the actual cause of an error instead of trying random fixes.

## 2. Which decision did I reverse, and why?

One important decision I changed was how much the product should depend on AI-powered workload intake. Initially, I planned to rely more heavily on AI intake because describing workloads in plain English makes the product easier to use. Users can explain their requirements without manually understanding every input field.

However, while developing the feature, I realised that AI extraction can miss information, make assumptions or produce values that need correction. This is especially important for a cost calculator because incorrect request counts or token estimates can produce misleading savings results.

I therefore made manual workload input an important part of Meterline instead of treating it as a secondary option. Users can enter their workload information directly, while AI intake remains available as a faster starting point.

I also included validation and review of the extracted information so users can check the suggested values before relying on them.

This decision made the product more flexible. It can still help users who prefer natural-language input, but it does not force them to trust every AI-generated value. I learned that AI should reduce effort without removing user control, especially when financial estimates are involved.

## 3. How did the intake prompt evolve? Include a failing input and what changed.

The Gemini intake prompt went through changes while I was connecting natural-language descriptions to the application's workload schema.

One issue I found was a mismatch between the quality labels used in the prompt and the values accepted by the application. An earlier prompt used labels such as `low`, `good` and `high`, while the application schema expected `frontier`, `good` and `cheapest`. This meant that the AI could return an understandable response that still failed application validation.

I corrected this by aligning the prompt's allowed values with the schema. I also made the expected JSON structure more explicit and added instructions for supported task categories, positive numeric estimates and an `inferred` field to identify values that were estimated rather than directly provided.

For example, a workload description mentioning a large number of support chats and a GPT-4-class model needed to be converted into structured workload fields. The output had to use a supported model identifier and valid quality selection rather than inventing unsupported values.

I added schema validation so malformed JSON, unknown models and out-of-range values could be rejected safely. I also maintained manual input as a fallback.

The main lesson was that a good prompt is not enough. AI output must be checked against application rules before it is used.

## 4. Which AI coding tools did I use, and what mistake did I catch?

I used ChatGPT as a coding assistant during the development of Meterline. I used it to help reason about implementation choices, understand errors, improve validation, plan tests and prepare project documentation.

However, I did not treat generated suggestions as automatically correct. I checked the actual project files, reviewed terminal output and ran commands to verify that changes worked. One important mistake I caught was the mismatch between the quality labels in the Gemini prompt and the values accepted by the application's schema. Without checking the prompt and schema together, the intake feature could have continued producing responses that failed validation.

I also learned to be careful when using terminal commands to edit documentation. Some pasted commands did not produce the intended file contents, so I checked the resulting files instead of assuming the command had worked.

For code changes, I used linting, TypeScript checks and automated tests as verification steps. The project eventually had 24 passing automated tests covering cost calculations, rate limiting and intake validation.

My biggest learning from using AI coding assistance was that it can speed up development, but responsibility for reviewing, testing and understanding the final implementation remains with the developer.

## 5. Self-assessment

These ratings reflect my experience building Meterline during this assignment.

- **Discipline: 7/10** — I continued working through implementation issues and documentation requirements. However, I could have planned the documentation and submission checklist earlier instead of leaving several items until the final stage.

- **Code quality: 7/10** — I used TypeScript, Zod validation, automated tests and lint checks. The project has a clear separation between important application responsibilities. However, model pricing verification and production-level infrastructure still need improvement.

- **Design: 7/10** — I built a focused interface with workload entry, cost analysis and shareable reports. I tried to keep the main workflow understandable, but more usability testing with actual developers would help identify improvements.

- **Problem solving: 8/10** — I worked through hydration errors, prompt and schema mismatches, deployment dependency issues and testing problems. I learned to investigate errors and verify fixes rather than relying only on assumptions.

- **Product thinking: 8/10** — I considered user trust, manual control, transparent cost assumptions and the limitations of estimated savings. I also documented business model and growth assumptions instead of presenting hypothetical numbers as actual results.

## Final reflection

Building Meterline helped me understand that developing a useful product involves more than writing code. It requires understanding user problems, making reasonable technical decisions, testing important behaviour and communicating limitations honestly.

If I continued this project, my next priorities would be verifying all configured model prices, improving persistent infrastructure, testing the product with more developers and collecting structured customer feedback. I would also work on making the cost recommendations more evidence-based and measuring whether users actually find the suggested savings useful.