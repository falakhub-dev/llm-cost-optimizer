# Project Retrospective

## 1. What was the hardest bug, and how did I debug it?

The most challenging bug was a React hydration mismatch. The page rendered different content on the server and in the browser, which caused React to report a hydration error. I reviewed the error message, checked the components that depended on browser-side state and worked through the rendering differences. I also ran linting and type checks after the fix. This taught me that client-side persistence and server rendering need careful handling. A feature can work in the browser and still fail during the initial server render.

## 2. Which decision did I reverse, and why?

I initially focused on adding features quickly, but I changed my approach to prioritize validation, transparency and a manual fallback. AI-generated workload details can be incomplete or incorrect, so users should be able to review and edit the suggested values. I also kept the cost optimizer as an estimator rather than suggesting that it automatically changes production workloads. This makes the product more honest and gives users control over important decisions.

## 3. How did the intake prompt evolve?

An earlier version of the Gemini intake prompt used quality labels such as low, good and high, while the application schema expected frontier, good and cheapest. This mismatch could cause otherwise useful model output to fail validation. I aligned the prompt's allowed values with the schema and made the expected JSON structure explicit. I also added instructions for positive numeric estimates, supported task categories and an inferred field to identify assumptions. The experience showed me that prompts and application schemas must be designed together. Prompt instructions alone are not enough; structured output still needs validation.

## 4. Which AI coding tools did I use, and what mistake did I catch?

I used ChatGPT as a coding assistant to reason about implementation, debugging, tests and documentation. I treated its suggestions as drafts and checked them against the project rather than assuming they were correct. One important issue was the mismatch between the AI prompt's quality labels and the application's accepted schema values. I also had to verify terminal commands and file contents after pasting because incomplete commands can create incomplete documentation. This reinforced the importance of reading generated code, running tests and checking actual output.

## 5. Self-assessment

These are my draft self-ratings and should be adjusted to reflect my own experience.

- **Discipline: 7/10** — I continued working through bugs and assignment requirements, although the documentation and schedule could have been organized earlier.
- **Code quality: 7/10** — I used TypeScript, validation, linting and automated tests, but pricing assumptions and production readiness still need further review.
- **Design: 7/10** — The application has a focused workflow and report experience, with room for more usability testing.
- **Problem solving: 8/10** — I investigated hydration, schema and deployment issues and used tests to verify fixes.
- **Product thinking: 8/10** — I considered user trust, transparent estimates, manual review, customer feedback and business assumptions.

## Final reflection

Building Meterline helped me understand that a useful developer tool needs more than working code. It also needs clear assumptions, reliable calculations, understandable results, honest limitations and feedback from real users. My next priority would be to verify model pricing, improve customer trust and test the product with more developers.
