# Developer guide

This project separates release policy from its browser presentation. Changes to tests and documentation can improve confidence without changing the published console. Changes to policy or the interface require a separate review of their observable effects.

## Reproducible setup

Use Node.js 24 or newer and npm. The lockfile pins the installed dependency versions; `npm ci` installs those versions and fails if the lockfile and package manifest disagree. Python 3 is optional, for serving the static site locally.

From the repository root:

```sh
cd projects/release-readiness
npm ci --ignore-scripts
npm run typecheck
npm test
npm run build
git diff --exit-code -- dist
```

The last command is a drift check, not a build: it exits unsuccessfully if regenerated JavaScript differs from the checked-in files. For an intentional TypeScript change, review and commit the corresponding `dist/` output. For tests-only or documentation-only changes, investigate any output drift rather than committing unrelated generated changes.

The test runner can run the TypeScript assessment source directly under Node.js 24 without installing dependencies. This executes the code but does **not** replace static type checking:

```sh
node --test tests/*.test.mjs
```

To preview the entire site while preserving the console's relative portfolio link, run this command from the **repository root**, in another terminal:

```sh
python3 -m http.server 8080
```

Visit `http://localhost:8080/projects/release-readiness/`. Opening `index.html` directly from disk is not a supported preview because the browser loads ES modules. External font availability can affect typography; the CSS includes fallback fonts.

## Module responsibilities

| File | Responsibility | Boundary |
| --- | --- | --- |
| `src/assessment.ts` | `parseRelease` validates and normalizes evidence; `assessRelease` evaluates all five gates | No DOM access, persistence, network calls, or deployment side effects |
| `src/main.ts` | Form collection, scenario selection, evaluation, finding rendering, JSON import/export, and stale-result handling | Browser-only; imports the assessment module |
| `index.html` / `styles.css` | Console structure, responsive layout, visual states, and reduced-motion styling | Changes can affect visible behavior |
| `policy.html` | Human-readable policy reference | Must agree with actual assessment rules |
| `examples/` | Synthetic evidence files and a reproducible demonstration guide | Not loaded by the running application |
| `dist/` | JavaScript emitted from `src/` by `tsconfig.build.json` | Published browser assets; do not edit by hand |

The type checker uses strict TypeScript settings. The build configuration emits ES modules into `dist/`. No bundler or server process is required in production. GitHub Pages serves the HTML, CSS, and generated JavaScript.

### Evidence flow

1. Form controls supply strings; the interface converts count fields to numbers and builds a release object. Imports instead use `JSON.parse` on the selected file's text.
2. `parseRelease` checks the evidence and returns a normalized object with fresh nested count objects. Unrecognized fields are omitted.
3. `assessRelease` validates evidence again, validates the chosen threshold, and returns the decision plus every finding.
4. The interface uses text nodes to render imported names and finding details. Editing evidence hides the previous result until evaluation.
5. Export serializes collected evidence with two-space JSON indentation. The threshold and resulting decision are not part of the evidence file.

The default threshold is 0.95 in the engine and 95% in the form. A blocker always takes precedence over warnings. A failed test gate cannot be compensated for by successful approvals or other checks.

## Test map and focused commands

Run these commands from the project directory:

| Suite | What it protects | Focused command |
| --- | --- | --- |
| `assessment.test.mjs` | Core decisions, missing evidence, basic validation, and non-mutation | `node --test tests/assessment.test.mjs` |
| `validation.test.mjs` | Invalid values for every count field, safe integers, container shapes, names, CI strings, normalization, and independent copies | `node --test tests/validation.test.mjs` |
| `policy.test.mjs` | Threshold endpoints, unrounded comparisons, approval gaps, multiple blockers, warning precedence, and invalid policy values | `node --test tests/policy.test.mjs` |
| `evidence-contract.test.mjs` | Actual JSON fixtures, known decisions and findings, fixture inventory, and serialization/reparse stability | `node --test tests/evidence-contract.test.mjs` |

The suite currently reports 108 tests including nested validation subtests. The count is not a coverage percentage. Prefer a case that guards a real failure mode over assertions that merely restate implementation details.

The Node suites do not prove browser layout, keyboard behavior, file-picker events, downloaded Blob behavior, cross-page transitions, or screen-reader announcements. A successful build also does not prove these interactions. Review browser behavior separately when changing the interface.

## Continuous integration and deployment

The repository workflow at `../../../.github/workflows/release-readiness.yml` runs for relevant pushes to `main`, relevant pull requests, and manual dispatch. It installs from the lockfile, type-checks, runs tests, builds, and checks for drift in `dist/`. The workflow has read-only repository contents permission.

GitHub Pages has its own build and deployment run. Passing the project checks and completing Pages publication are distinct results; report the actual status of each rather than assuming one implies the other.

## Known boundaries

- Evidence, approvals, and CI status are self-reported. There is no authenticated CI adapter, audit trail, risk approval process, or deployment integration.
- The browser rejects import files larger than 100,000 bytes. The pure parser does not enforce file size or the form's 160-character name limit; those checks belong to different layers.
- The runtime CI check currently compares `String(value.ci)` against supported values. Non-string values with matching string coercion are not comprehensively rejected. For example, JSON `"ci": ["passed"]` passes that check but does not count as a passing CI gate. Tightening this is a separately scoped behavior change, not a tests-only maintenance edit.
- JSON cannot faithfully preserve nonfinite numbers or `undefined`. Input validation tests exercise those JavaScript values directly, while fixture tests exercise ordinary JSON-compatible evidence.
- A ready decision means only that the configured gates passed. Security reviews, rollback planning, performance budgets, data migration safety, and release-owner judgment remain outside this model.

## Making a behavior-preserving change

Read the current branch and recent commits before editing. Keep the change focused, run the relevant suite and standard checks, and review the changed-file list. Tests and documentation should not modify HTML, CSS, TypeScript, generated JavaScript, routes, or dependencies unless those changes are explicitly within scope. Preserve concurrent work and use the current branch head when publishing; never rewrite history just to make a maintenance commit.
