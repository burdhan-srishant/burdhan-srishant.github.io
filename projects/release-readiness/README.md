# Release Control — Release Readiness Dashboard

A TypeScript portfolio project that translates technical release evidence into an explainable business decision: **Ready**, **Risk review**, or **Blocked**.

## Business problem
A high test pass rate alone does not mean a release is safe. Pending CI, critical defects, and missing approvals can still make deployment inappropriate. This project keeps each gate visible instead of hiding risk inside an averaged score.

## Implemented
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
npm ci --ignore-scripts
npm run typecheck
```

## Policy
The default minimum test pass rate is 95%. Any critical defect, failed/pending CI, missing required approval, or insufficient test evidence blocks release. High-priority bugs trigger risk review if no blocker exists. The threshold is a demonstration policy, not an industry standard. "Ready" means these checks pass, not a guarantee of production safety.

## Interface
A light mission-control console with cobalt accents, Space Grotesk headings, IBM Plex Mono instrumentation, a responsive navigation rail, and a dedicated policy reference page. Gate findings animate into view; reduced-motion preferences disable animation. The previous portfolio-inspired styling has been replaced with a distinct project identity.

## Dashboard
Editable release evidence, three synthetic scenarios, a configurable test threshold, JSON import/export, and explanations for every decision. Changes hide stale decisions until you evaluate again. Imported names are rendered as text, never HTML.

```sh
npm run build
python3 -m http.server 8080
```

Visit http://localhost:8080. Browser modules require serving over HTTP, not opening the HTML file directly. Built JavaScript is checked in under `dist/` for GitHub Pages. Rebuild it after changing TypeScript.

## Roadmap
More policy controls and an optional read-only GitHub adapter. Automated CI and a portfolio project link are implemented. No credentials or private company data are used.

## Developer resources
- [Developer guide](docs/DEVELOPMENT.md): reproducible setup, module responsibilities, test coverage, build checks, and known limitations.
- [Synthetic evidence examples](examples/README.md): downloadable fixtures and browser import/export steps.

## Limitations
This is a decision-support demo, not a deployment gate. Inputs and approvals are self-reported. It cannot verify freshness, approve risk exceptions, or deploy code. Files stay in the browser and are not persisted. Evidence exports contain the release inputs; the chosen threshold is a separate session setting.

## Design tradeoffs
The assessment is a pure function, separate from the interface. Runtime validation is still needed because TypeScript types disappear at runtime. No weighted readiness percentage is presented: a strong metric must not offset a failed safety gate.
