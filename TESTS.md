# Automated Tests

## Test framework

Vitest is used for automated tests.

Run the complete suite with:

```bash
npm test
```

## Test files

### lib/costEngine.test.ts
Tests cost calculations and optimization logic, including:
- Current workload cost calculation.
- Optimized cost calculation.
- Savings and lever breakdown.
- Model downgrade and routing behaviour.
- Caching and batch optimization calculations.
- Committed discount assumptions.
- Avoiding overlapping or double-counted savings.

### lib/rateLimit.test.ts
Tests request protection logic, including:
- Per-IP request limits.
- Request window behaviour.
- Daily call cap.
- Budget reservation and limit behaviour.

### lib/intakeSchema.test.ts
Tests validation of AI intake data, including:
- Valid structured workload data.
- Invalid or incomplete data.
- Rejection of values outside the expected schema.

## Verification commands

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

## Latest recorded test status

The latest completed test run reported 24 passing tests across 3 test files:
- costEngine: 10 tests
- rateLimit: 11 tests
- intakeSchema: 3 tests

These results describe the recorded run; rerun the commands before final submission.
