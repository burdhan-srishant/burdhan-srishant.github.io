# Release Readiness Dashboard

A TypeScript portfolio project that translates technical release evidence into an explainable business decision: **Ready**, **Risk review**, or **Blocked**.

## Business problem
A high test pass rate alone does not mean a release is safe. Pending CI, critical defects, and missing approvals can still make deployment inappropriate. This project keeps each gate visible instead of hiding risk inside an averaged score.

## Milestone 1: policy engine
- Typed release inputs with runtime validation for untrusted data.
- Independent checks for tests, critical defects, CI, approvals, and high-priority bugs.
- Deterministic decisions with a reason for each check.
- Boundary and failure-mode tests using Node's built-in test runner.

## Run locally
Requires Node.js 24 or newer. Tests run directly against the TypeScript source without installing dependencies:

```sh
node --test tests/*.test.mjs
```

For static type checking:

```sh
npm install
npm run typecheck
```

## Policy
The default minimum test pass rate is 95%. Any critical defect, failed/pending CI, missing required approval, or insufficient test evidence blocks release. High-priority bugs trigger risk review if no blocker exists. The threshold is a demonstration policy, not an industry standard. "Ready" means these checks pass, not a guarantee of production safety.

## Planned increments
Interactive dashboard, synthetic scenarios, JSON import/export, automated checks, and a portfolio demo link. Later: an optional read-only GitHub adapter. No credentials or private company data are used.

## Design tradeoffs
The assessment is a pure function, separate from the interface. Runtime validation is still needed because TypeScript types disappear at runtime. No weighted readiness percentage is presented: a strong metric must not offset a failed safety gate.
