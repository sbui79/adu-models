import copy, datetime, json, os, subprocess, sys, tempfile, unittest
import yaml
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, "site-build"))
import build_city_data as B  # noqa: E402

YAML = os.path.join(ROOT, "data", "cities.yaml")
HUD = os.path.join(ROOT, "data", "hud_fmr_fy2026.csv")
TODAY = datetime.date(2026, 12, 18)


def load():
    with open(YAML) as fh:
        return yaml.safe_load(fh)


def run_with(doc, today=TODAY):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "c.yaml")
        with open(p, "w") as fh:
            yaml.safe_dump(doc, fh)
        return B.build(p, HUD, today)


class RealData(unittest.TestCase):
    def test_real_file_validates(self):
        data, errors, warns = B.build(YAML, HUD, TODAY)
        self.assertEqual(errors, [])
        self.assertEqual(warns, [])
        self.assertEqual([c["slug"] for c in data["cities"]],
                         ["san-jose", "oakland", "fremont", "sunnyvale", "san-francisco"])

    def test_hud_values_match_published_schedule(self):
        data, _, _ = B.build(YAML, HUD, TODAY)
        by = {c["slug"]: c["rent"] for c in data["cities"]}
        # FY2026 FMR schedule rows: the calculator uses the 1BR figure for both low and high
        self.assertEqual((by["san-jose"]["low"], by["san-jose"]["high"]), (2982, 2982))
        self.assertEqual((by["sunnyvale"]["low"], by["sunnyvale"]["high"]), (2982, 2982))
        self.assertEqual((by["oakland"]["low"], by["oakland"]["high"]), (2385, 2385))
        self.assertEqual((by["fremont"]["low"], by["fremont"]["high"]), (2385, 2385))
        self.assertEqual((by["san-francisco"]["low"], by["san-francisco"]["high"]), (2977, 2977))

    def test_every_number_has_source_or_unknown(self):
        data, _, _ = B.build(YAML, HUD, TODAY)
        for c in data["cities"]:
            self.assertTrue(B.is_url(c["cost_per_sqft"]["source_url"]))
            self.assertTrue(B.is_url(c["rent"]["source_url"]))
            for f in c["fees"]:
                if not B.is_unknown(f["amount_or_rule"]):
                    self.assertTrue(B.is_url(f["source_url"]), f)

    def test_output_is_deterministic(self):
        with tempfile.TemporaryDirectory() as d:
            a, b = os.path.join(d, "a.json"), os.path.join(d, "b.json")
            for out in (a, b):
                self.assertEqual(B.main(["--out", out, "--today", "2026-12-18"]), 0)
            with open(a) as fa, open(b) as fb:
                self.assertEqual(fa.read(), fb.read())


class Validation(unittest.TestCase):
    def test_missing_source_is_an_error(self):
        doc = load()
        del doc["cities"][0]["cost_per_sqft"]["source_url"]
        _, errors, _ = run_with(doc)
        self.assertTrue(any("source_url" in e for e in errors), errors)

    def test_stated_fee_without_source_is_an_error(self):
        doc = load()
        doc["cities"][1]["fees"][2]["amount_or_rule"] = "$1,234"  # a number with no URL
        doc["cities"][1]["fees"][2]["source_url"] = "unknown"
        _, errors, _ = run_with(doc)
        self.assertTrue(any("source_url" in e for e in errors), errors)

    def test_unknown_fee_is_fine(self):
        doc = load()
        doc["cities"][1]["fees"][2]["amount_or_rule"] = "unknown"
        doc["cities"][1]["fees"][2]["source_url"] = "unknown"
        _, errors, _ = run_with(doc)
        self.assertEqual(errors, [])

    def test_construction_basis_needs_sourced_percentages(self):
        doc = load()
        sf = [c for c in doc["cities"] if c["slug"] == "san-francisco"][0]
        sf["design_pct"] = "unknown"
        _, errors, _ = run_with(doc)
        self.assertTrue(any("design_pct" in e for e in errors), errors)

    def test_low_above_high_is_an_error(self):
        doc = load()
        doc["cities"][0]["cost_per_sqft"]["low"] = 900
        _, errors, _ = run_with(doc)
        self.assertTrue(any("above high" in e for e in errors), errors)

    def test_unknown_hud_area_is_an_error(self):
        doc = load()
        doc["cities"][0]["hud_area"] = "Nowhere, CA"
        _, errors, _ = run_with(doc)
        self.assertTrue(any("HUD" in e for e in errors), errors)

    def test_duplicate_slug(self):
        doc = load()
        doc["cities"][1]["slug"] = doc["cities"][0]["slug"]
        _, errors, _ = run_with(doc)
        self.assertTrue(any("duplicate" in e for e in errors), errors)


class Stale(unittest.TestCase):
    def test_old_entry_warns_after_180_days(self):
        _, errors, warns = B.build(YAML, HUD, datetime.date(2027, 6, 16))  # 181 days after 2026-12-17
        self.assertEqual(errors, [])
        self.assertTrue(warns and all("181 days" in w for w in warns[:1]), warns[:2])

    def test_exactly_180_days_does_not_warn(self):
        _, _, warns = B.build(YAML, HUD, datetime.date(2027, 6, 15))  # 180 days
        self.assertEqual(warns, [])


if __name__ == "__main__":
    unittest.main()
