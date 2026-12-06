import json
import random
import shutil
import subprocess
import unittest

from build_data import ROOT, render_data
from simulator import BANDS, DEFAULT_WEIGHTS, rank_vendors


class BrowserParityTests(unittest.TestCase):
    def test_generated_data_is_current(self):
        self.assertEqual((ROOT / "vendor-data.mjs").read_text(encoding="utf-8"), render_data())

    @unittest.skipUnless(shutil.which("node"), "Node.js is needed to execute the browser module")
    def test_browser_rankings_match_python(self):
        vendors = json.loads((ROOT / "vendors.json").read_text(encoding="utf-8"))
        rng = random.Random(2026)
        cases = [DEFAULT_WEIGHTS, dict.fromkeys(BANDS, 100)]
        cases += [{key: int(key == focus) for key in BANDS} for focus in BANDS]
        cases += [{key: rng.randint(1, 100) for key in BANDS} for _ in range(50)]
        script = """
import fs from 'node:fs';
import data from './vendor-data.mjs';
import { rankVendors } from './ranking.mjs';
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(cases.map(weights => rankVendors(data, weights))));
"""
        output = subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT,
                                input=json.dumps(cases), capture_output=True, text=True, check=True)
        actual = json.loads(output.stdout)
        self.assertEqual(len(actual), len(cases))
        for weights, rows in zip(cases, actual):
            with self.subTest(weights=weights):
                expected = rank_vendors(vendors, weights)
                self.assertEqual([row["name"] for row in rows], [row["name"] for row in expected])
                for browser, python in zip(rows, expected):
                    self.assertAlmostEqual(browser["total"], python["total"], places=12)
                    for key in BANDS:
                        self.assertAlmostEqual(browser["contributions"][key],
                                               python["contributions"][key], places=12)
