import json
import unittest
from pathlib import Path

from simulator import rank_vendors


class ScoringTests(unittest.TestCase):
    def setUp(self):
        self.vendors = json.loads(Path(__file__).with_name("vendors.json").read_text())

    def test_cost_security_and_speed_priorities_change_the_winner(self):
        for criterion, winner in [("cost", "Alder Systems"), ("security", "Northline Cloud"),
                                  ("effort", "Fieldstone Works")]:
            with self.subTest(criterion=criterion):
                weights = dict.fromkeys(("cost", "reliability", "security", "effort"), 0)
                weights[criterion] = 1
                self.assertEqual(rank_vendors(self.vendors, weights)[0]["name"], winner)

    def test_known_cost_score_and_contribution(self):
        vendor = dict(self.vendors[0], cost=100000)
        row, = rank_vendors([vendor], dict(cost=2, reliability=0, security=0, effort=0))
        self.assertEqual(row["scores"]["cost"], 50)
        self.assertEqual(row["contributions"]["cost"], 50)
        self.assertEqual(row["total"], 50)

    def test_proportional_weights_are_equivalent(self):
        self.assertEqual(rank_vendors(self.vendors),
                         rank_vendors(self.vendors, dict(cost=60, reliability=60, security=50, effort=30)))

    def test_outside_bands_are_clamped_and_independent_of_other_vendors(self):
        first = dict(self.vendors[0], cost=0, effort=50)
        sole, = rank_vendors([first])
        self.assertEqual((sole["scores"]["cost"], sole["scores"]["effort"]), (100, 0))
        self.assertIn(sole, rank_vendors([first, *self.vendors[1:]]))

    def test_bad_weights_and_vendor_values_are_rejected(self):
        for value in (float("nan"), float("inf"), True, "50", -1):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    rank_vendors(self.vendors, dict(cost=value, reliability=30, security=25, effort=15))
        with self.assertRaises(ValueError):
            rank_vendors(self.vendors, dict(cost=0, reliability=0, security=0, effort=0))
        with self.assertRaises(ValueError):
            rank_vendors([dict(self.vendors[0], reliability=101)])

    def test_exact_ties_sort_by_name(self):
        self.assertEqual([r["name"] for r in rank_vendors([
            dict(self.vendors[0], name="Zeta"), dict(self.vendors[0], name="alpha")
        ])], ["alpha", "Zeta"])


if __name__ == "__main__":
    unittest.main()
