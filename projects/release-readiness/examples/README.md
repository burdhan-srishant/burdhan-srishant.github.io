# Synthetic release evidence

These files contain invented evidence for repeatable demonstrations, not company data. They use the same values as the console's three sample scenarios, but the application does not load these files at runtime.

| File | Expected decision at 95% | Blocking checks | Review checks |
| --- | --- | --- | --- |
| `ready.json` | Ready | None | None |
| `review.json` | Risk review | None | High-priority defects |
| `blocked.json` | Blocked | Tests, critical defects, CI, approvals | High-priority defects |

## Reproduce a browser import/export

1. Save one of the JSON files locally. On GitHub, open the file and use **Download raw file**.
2. Open the [Release Control console](https://burdhan-srishant.github.io/projects/release-readiness/), and leave **Minimum test pass rate** at `95`.
3. Choose **Import JSON** and select the saved file. Successful imports are evaluated automatically.
4. Select **Export evidence** to download `release-evidence.json`.
5. Import that export with the same threshold. The evidence and decision should match the original.

All files are below the console's 100 KB import limit. Evidence files contain a release name, test counts, defect counts, CI status, and approval counts. They do not contain the minimum pass threshold, a stored decision, an approval signature, or verified CI results. Changing the threshold can change the result for the same evidence.

## Automated contract check

From the project directory with Node.js 24 or newer:

```sh
node --test tests/evidence-contract.test.mjs
```

The tests read these actual files, validate them with `parseRelease`, check their expected findings with `assessRelease`, and serialize/reparse evidence using the console's two-space JSON export format. These are parser and data-contract checks; they do not exercise browser file-picker events or downloaded Blob handling.

To add a fixture, add its expected decision, pass rate, blocking gates, and review gates to the test manifest. An inventory check fails if a JSON example has no corresponding expectation.
