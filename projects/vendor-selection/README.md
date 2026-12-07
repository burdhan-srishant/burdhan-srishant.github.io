# Vendor Selection Simulator

A Python decision model for comparing fictional software vendors on annual cost, uptime, security checklist coverage, and implementation effort.

- Run the model tests with `python3 -m unittest -v` from this directory.
- `simulator.py` maps measurements to fixed scoring bands, normalizes relative weights, and returns each vendor's score and criterion contributions.
- `vendors.json` is synthetic. Scores are a comparison aid; they do not verify vendor claims, replace due diligence, or enforce procurement requirements.

Fixed scoring bands keep the same vendor's score stable when another proposal is added. Lower cost and fewer implementation weeks score better. Check the source for the illustrative band endpoints. Rankings use unrounded totals, with names used to order exact ties.

## Browser demo

From this folder, run `python3 -m http.server 8000` and visit
`http://localhost:8000/`. For the portfolio backlink to work locally, serve the
repository root instead and open `/projects/vendor-selection/`.

The static site needs no backend or external runtime. Python generates the fixed
criterion scores and raw proposal data in `vendor-data.mjs`; browser JavaScript
reweights those scores when the sliders move. After changing the Python model or
proposal data, run `python3 build_data.py` and commit the regenerated module.
With Node.js installed, `python3 -m unittest -v` also runs the actual browser
ranking module against the Python engine for 56 weight configurations.

The browser offers four starting profiles: Balanced, Budget first, Risk first,
and Fast rollout. Edit their sliders to explore a custom profile. The breakdown
shows each criterion’s weight share and the points it adds to each vendor's
total; individual displayed values are rounded only for presentation.

## Sensitivity check

The demo tests each integer slider value from 0 to 100 while leaving the other
three sliders unchanged. For each direction that can produce a different
outright leader, it shows the closest setting and the resulting lead over second
place. Gaps of at most one billionth of a point count as ties in this analysis,
to avoid treating floating-point noise as a reversal. Current co-leaders are
excluded as possible new leaders. An empty result does not rule out a switch
that requires changing two or more weights. Run `node --test sensitivity.test.mjs`
to check the analysis.

The in-page scoring guide documents the four fixed bands, normalized weight
shares, worked cost example, and tie handling. If the Python bands change,
update the guide along with the generated browser data.

## Reproduce the browser checks

The dependency-free model checks run with `python3 -m unittest -v` (the Python
suite also runs browser ranking parity when Node.js is present). Run the
sensitivity suite separately with `node --test sensitivity.test.mjs`.

For the optional full browser check, install Playwright locally. This is a
development-only tool and is not part of the static deployment:

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
python3 -m http.server 8000
```

In a second terminal in the project directory, run `node smoke-browser.mjs`.
The script checks the default ranking, keyboard slider input, presets, an
invalid all-zero scenario, reset, a known sensitivity result, methodology
navigation, and horizontal overflow at desktop and phone widths. Set
`VENDOR_DEMO_URL` to a different demo URL ending in `/` to test that deployment.
`VENDOR_BROWSER_EXECUTABLE` optionally points to an existing Chromium binary.
Do not commit the optional browser installation or Python bytecode.
