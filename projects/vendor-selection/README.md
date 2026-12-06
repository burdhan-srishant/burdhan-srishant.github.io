# Vendor Selection Simulator

A Python decision model for comparing fictional software vendors on annual cost, uptime, security checklist coverage, and implementation effort.

- Run the model tests with `python3 -m unittest -v` from this directory.
- `simulator.py` maps measurements to fixed scoring bands, normalizes relative weights, and returns each vendor's score and criterion contributions.
- `vendors.json` is synthetic. Scores are a comparison aid; they do not verify vendor claims, replace due diligence, or enforce procurement requirements.

Fixed scoring bands keep the same vendor's score stable when another proposal is added. Lower cost and fewer implementation weeks score better. Check the source for the illustrative band endpoints. Rankings use unrounded totals, with names used to order exact ties.
