#!/usr/bin/env python3
"""Build data/cities.json from data/cities.yaml + data/hud_fmr_fy2026.csv.

Usage (from the repo root, with the project venv):
    .venv/bin/python site-build/build_city_data.py [--today YYYY-MM-DD] [--max-age 180]

Rules enforced (exit code 1 if broken):
  - every value is either the word "unknown" or has a source URL and a checked_on date
  - cost model fields are consistent (all_in vs construction)
  - every city's HUD area exists in the HUD CSV
Warnings (exit code 0): any checked_on older than --max-age days (default 180).
The output is deterministic (no build timestamp) so running it twice gives the same file.
"""
import argparse
import csv
import datetime
import json
import os
import re
import sys

try:
    import yaml
except ImportError:  # pragma: no cover
    sys.exit("PyYAML missing. Run: python3 -m venv .venv && .venv/bin/pip install -r site-build/requirements.txt")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASES = {"all_in", "construction"}
SCOPES = {"city", "county", "regional_reference"}
URL_RE = re.compile(r"^https?://\S+$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
UNKNOWN = "unknown"


def is_unknown(v):
    """True for the bare word 'unknown' or text that starts with 'unknown' (e.g. 'unknown (reason)')."""
    return isinstance(v, str) and v.strip().lower().startswith(UNKNOWN)


def is_url(v):
    return isinstance(v, str) and bool(URL_RE.match(v))


def parse_date(v):
    if isinstance(v, datetime.date):
        return v
    if isinstance(v, str) and DATE_RE.match(v):
        try:
            return datetime.date.fromisoformat(v)
        except ValueError:
            return None
    return None


def check_sourced(obj, where, errors, need_name=False):
    """A sourced item needs a http(s) source_url and a valid checked_on."""
    if not isinstance(obj, dict):
        errors.append("%s: expected a mapping with source_url and checked_on" % where)
        return
    if not is_url(obj.get("source_url")):
        errors.append("%s: source_url must be an http(s) URL" % where)
    if parse_date(obj.get("checked_on")) is None:
        errors.append("%s: checked_on must be YYYY-MM-DD" % where)
    if need_name and not obj.get("source_name"):
        errors.append("%s: source_name missing" % where)


def validate_city(c, hud_rows, defaults, errors):
    name = c.get("city", "?")
    w = "city %s" % name
    for k in ("city", "slug", "county", "hud_area", "hud_area_code", "cost_per_sqft", "design_pct", "city_fees_pct",
              "fees", "school_fee_per_sqft", "permit_steps", "pre_approved_plans_url", "adu_page_url", "notes"):
        if k not in c:
            errors.append("%s: missing field %s" % (w, k))
    if errors and any(e.startswith(w + ": missing") for e in errors):
        return
    if not re.match(r"^[a-z0-9-]+$", str(c["slug"])):
        errors.append("%s: slug must be lowercase letters, digits and dashes" % w)
    if c["hud_area"] not in hud_rows:
        errors.append("%s: hud_area %r not found in HUD CSV" % (w, c["hud_area"]))
    # cost
    cp = c["cost_per_sqft"]
    if is_unknown(cp):
        pass
    else:
        for k in ("low", "high"):
            if not isinstance(cp.get(k), int) or cp[k] <= 0:
                errors.append("%s: cost_per_sqft.%s must be a positive whole number" % (w, k))
        if isinstance(cp.get("low"), int) and isinstance(cp.get("high"), int) and cp["low"] > cp["high"]:
            errors.append("%s: cost_per_sqft low is above high" % w)
        if cp.get("basis") not in BASES:
            errors.append("%s: cost_per_sqft.basis must be one of %s" % (w, sorted(BASES)))
        if cp.get("scope") not in SCOPES:
            errors.append("%s: cost_per_sqft.scope must be one of %s" % (w, sorted(SCOPES)))
        check_sourced(cp, w + " cost_per_sqft", errors, need_name=True)
        for pk in ("design_pct", "city_fees_pct"):
            pv = c[pk]
            if cp.get("basis") == "construction":
                if is_unknown(pv) or pv == "not_needed":
                    errors.append("%s: %s must be a sourced range when basis is construction" % (w, pk))
                else:
                    for k in ("low", "high"):
                        if not isinstance(pv.get(k), (int, float)) or not 0 <= pv[k] <= 1:
                            errors.append("%s: %s.%s must be a fraction between 0 and 1" % (w, pk, k))
                    check_sourced(pv, "%s %s" % (w, pk), errors, need_name=True)
            elif pv != "not_needed":
                errors.append("%s: %s must be 'not_needed' when basis is all_in" % (w, pk))
    # fees
    if not isinstance(c["fees"], list) or not c["fees"]:
        errors.append("%s: fees must be a non-empty list" % w)
    else:
        for i, f in enumerate(c["fees"]):
            fw = "%s fees[%d]" % (w, i)
            if f.get("amount_or_rule") == "use_default":
                if f.get("ref") not in defaults:
                    errors.append("%s: ref %r not found in defaults" % (fw, f.get("ref")))
                continue
            for k in ("name", "amount_or_rule", "applies_if", "source_url", "checked_on"):
                if k not in f:
                    errors.append("%s: missing %s" % (fw, k))
            if "amount_or_rule" in f and not is_unknown(f["amount_or_rule"]):
                # a stated value needs a real source
                check_sourced(f, fw, errors)
            elif "source_url" in f and not (is_unknown(f["source_url"]) or is_url(f["source_url"])):
                errors.append("%s: source_url must be a URL or 'unknown'" % fw)
    # school fee
    sf = c["school_fee_per_sqft"]
    if not is_unknown(sf):
        check_sourced(sf, w + " school_fee_per_sqft", errors)
    # urls
    for k in ("pre_approved_plans_url", "adu_page_url"):
        if not (is_unknown(c[k]) or is_url(c[k])):
            errors.append("%s: %s must be a URL or 'unknown'" % (w, k))
    if not (is_unknown(c["permit_steps"]) or isinstance(c["permit_steps"], list)):
        errors.append("%s: permit_steps must be a list or 'unknown'" % w)


def load_hud(path):
    rows = {}
    with open(path, newline="") as fh:
        for r in csv.DictReader(fh):
            for k in ("br0", "br1", "br2", "br3", "br4"):
                r[k] = int(r[k])
            rows[r["area_name"]] = r
    return rows


def collect_dates(obj, out, path=""):
    """Collect every (path, date) for checked_on keys."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == "checked_on":
                d = parse_date(v)
                if d:
                    out.append((path, d))
            else:
                collect_dates(v, out, path + "/" + str(k))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            collect_dates(v, out, "%s[%d]" % (path, i))


def stale_warnings(cities, hud_rows, today, max_age=180):
    """Return a list of warning strings for entries older than max_age days."""
    warns = []
    for c in cities:
        found = []
        collect_dates(c, found, c.get("city", "?"))
        for p, d in found:
            age = (today - d).days
            if age > max_age:
                warns.append("STALE %s: checked_on %s is %d days old (limit %d)" % (p, d, age, max_age))
    for name, r in hud_rows.items():
        d = parse_date(r["checked_on"])
        if d and (today - d).days > max_age:
            warns.append("STALE HUD %s: checked_on %s is %d days old (limit %d)" % (name, d, (today - d).days, max_age))
    return warns


def build(cities_yaml, hud_csv, today=None, max_age=180):
    """Return (data_dict, errors, warnings)."""
    today = today or datetime.date.today()
    with open(cities_yaml) as fh:
        doc = yaml.safe_load(fh)
    hud = load_hud(hud_csv)
    defaults = doc.get("defaults", {})
    errors, out_cities, slugs = [], [], set()
    for c in doc["cities"]:
        before = len(errors)
        validate_city(c, hud, defaults, errors)
        if c.get("slug") in slugs:
            errors.append("duplicate slug %s" % c.get("slug"))
        slugs.add(c.get("slug"))
        if len(errors) > before:
            continue
        h = hud[c["hud_area"]]
        fees = []
        for f in c["fees"]:
            if f.get("amount_or_rule") == "use_default":
                d = dict(defaults[f["ref"]])
                fees.append(d)
            else:
                fees.append(dict(f))
        item = {
            "city": c["city"], "slug": c["slug"], "county": c["county"],
            "hud_area": c["hud_area"], "hud_area_code": c["hud_area_code"],
            "cost_per_sqft": c["cost_per_sqft"],
            "design_pct": c["design_pct"], "city_fees_pct": c["city_fees_pct"],
            "rent": {
                "low": h["br0"], "high": h["br1"],
                "low_label": "HUD FY2026 Fair Market Rent, studio (0 bedroom)",
                "high_label": "HUD FY2026 Fair Market Rent, 1 bedroom",
                "area": h["area_name"], "counties": h["counties"],
                "source_url": h["source_url"], "checked_on": h["checked_on"],
                "conservative_note": "HUD Fair Market Rent is about the 40th percentile of local rents, so it is a conservative figure. Real market rent may be higher or lower.",
            },
            "fees": fees,
            "school_fee_per_sqft": c["school_fee_per_sqft"],
            "permit_steps": c["permit_steps"],
            "pre_approved_plans_url": c["pre_approved_plans_url"],
            "adu_page_url": c["adu_page_url"],
            "adu_page_status": c.get("adu_page_status", "unknown"),
            "notes": c["notes"],
        }
        out_cities.append(item)
    dates = []
    for c in out_cities:
        collect_dates(c, dates)
    data = {
        "schema": 1,
        "data_as_of": max([d for _, d in dates]).isoformat() if dates else "unknown",
        "oldest_check": min([d for _, d in dates]).isoformat() if dates else "unknown",
        "note": "Planning estimates only. Built from data/cities.yaml and data/hud_fmr_fy2026.csv by site-build/build_city_data.py.",
        "cities": out_cities,
    }
    warns = stale_warnings(doc["cities"], hud, today, max_age)
    return data, errors, warns


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--yaml", default=os.path.join(ROOT, "data", "cities.yaml"))
    ap.add_argument("--hud", default=os.path.join(ROOT, "data", "hud_fmr_fy2026.csv"))
    ap.add_argument("--out", default=os.path.join(ROOT, "data", "cities.json"))
    ap.add_argument("--today", default=None, help="override today's date (YYYY-MM-DD), for tests")
    ap.add_argument("--max-age", type=int, default=180)
    a = ap.parse_args(argv)
    today = datetime.date.fromisoformat(a.today) if a.today else datetime.date.today()
    data, errors, warns = build(a.yaml, a.hud, today, a.max_age)
    for w in warns:
        print("WARNING:", w, file=sys.stderr)
    if errors:
        for e in errors:
            print("ERROR:", e, file=sys.stderr)
        print("%d error(s); cities.json not written" % len(errors), file=sys.stderr)
        return 1
    with open(a.out, "w") as fh:
        json.dump(data, fh, indent=1, sort_keys=False)
        fh.write("\n")
    print("wrote %s (%d cities, %d warnings)" % (os.path.relpath(a.out, ROOT), len(data["cities"]), len(warns)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
