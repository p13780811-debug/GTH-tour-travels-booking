#!/usr/bin/env python3
"""TASK-03 offline, review-only proposal generator. No DB client or HTTP access.

JSONL snapshot records use table, id (destination UUID) or source/source_id
(OSM), current country/country_code/city, optional latitude/longitude/source_url.
Evidence is a separately human-reviewed JSON manifest with a pinned SHA256,
an ISO name/code crosswalk and per-identity evidence entries. Evidence must
match the exact canonical record and hash of the exported snapshot row.
No extraction-region, city-name, editorial or nearest-point guesses.
The output is a review report, NOT SQL or an import payload.
"""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path
from urllib.parse import urlsplit

def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)

def digest(value):
    return hashlib.sha256(canonical(value).encode("utf-8")).hexdigest()

def identity(row):
    if row.get("table") == "destinations" and re.fullmatch(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", str(row.get("id", ""))):
        return "destination:" + row["id"]
    if row.get("table") == "hotel_catalog" and row.get("source") == "osm" and re.fullmatch(r"(node|way|relation)/[1-9][0-9]{0,18}", str(row.get("source_id", ""))):
        return "osm:" + row["source_id"]
    raise ValueError("Invalid snapshot identity")

def blank(value):
    return value is None or isinstance(value, str) and not value.strip()

def missing(row):
    fields = ("country", "country_code") if row.get("table") == "destinations" else ("country_code", "city")
    # Punctuation-only country is malformed, not a trusted country.
    return [key for key in fields if blank(row.get(key)) or key=="country" and not any(c.isalpha() for c in str(row.get(key)))]

def coords(row):
    a,b=row.get("latitude"),row.get("longitude")
    return (a,b) if type(a) in (int,float) and type(b) in (int,float) and math.isfinite(a) and math.isfinite(b) and -90<=a<=90 and -180<=b<=180 else None

def evidence_url(value, key, kind):
    if not isinstance(value,str) or len(value)>1000:return False
    try:
        u=urlsplit(value)
        if u.scheme!="https" or u.username or u.password or u.port or u.query or u.fragment:return False
        if kind=="osm_exact":
            return key.startswith("osm:") and u.hostname in ("openstreetmap.org","www.openstreetmap.org") and u.path=="/"+key[4:]
        if kind=="wikidata_exact":
            return u.hostname in ("wikidata.org","www.wikidata.org") and bool(re.fullmatch(r"/(?:wiki|entity)/Q[1-9][0-9]*",u.path))
        if kind=="offline_boundary":
            # A reviewed country-boundary intersection result, not a nearest
            # country or a city claim. Its source version/hash is required.
            return u.hostname in ("www.geoboundaries.org","geoboundaries.org","www.naturalearthdata.com","naturalearthdata.com","data.humdata.org")
        return False
    except ValueError:return False

def proposal(row, evidence, iso):
    key=identity(row); fields=missing(row)
    if not fields:return {"identity":key,"status":"complete","fields":[]}
    result={"identity":key,"status":"unresolved","fields":fields}
    if not isinstance(evidence,dict):return result|{"reason":"no_reviewed_evidence"}
    kind=evidence.get("kind")
    if evidence.get("snapshot_sha256")!=digest(row) or not evidence_url(evidence.get("source_url"),key,kind) or not isinstance(evidence.get("source_version"),str) or not evidence["source_version"].strip():
        return result|{"reason":"identity_or_provenance_mismatch"}
    if kind=="wikidata_exact" and evidence.get("reviewed_identity_crosswalk") is not True:
        return result|{"reason":"unreviewed_entity_crosswalk"}
    if kind=="offline_boundary":
        if coords(row) is None or coords(evidence)!=coords(row) or evidence.get("unique_interior_match") is not True or not re.fullmatch(r"[a-f0-9]{64}",str(evidence.get("boundary_sha256",""))):
            return result|{"reason":"missing_unique_boundary_evidence"}
    if key.startswith("osm:") and kind!="offline_boundary" and (coords(row) is None or coords(row)!=coords(evidence)):
        return result|{"reason":"coordinate_mismatch"}
    code=evidence.get("country_code"); country=iso.get(code) if isinstance(code,str) and re.fullmatch(r"[A-Z]{2}",code) else None
    if not isinstance(country,str) or not country.strip() or evidence.get("country")!=country:
        return result|{"reason":"invalid_iso_crosswalk"}
    if "country_code" not in fields and row.get("country_code")!=code or row.get("table")=="destinations" and "country" not in fields and row.get("country")!=country:
        return result|{"reason":"conflicting_existing_geography"}
    candidate={}
    if "country_code" in fields:candidate["country_code"]=code
    if "country" in fields:candidate["country"]=country
    city=evidence.get("city")
    # Country polygon containment does not establish a municipal boundary.
    if "city" in fields and kind!="offline_boundary" and isinstance(city,str) and 2<=len(city.strip())<=120 and any(c.isalpha() for c in city) and evidence.get("explicit_city_evidence") is True:
        candidate["city"]=city.strip()
    if not candidate:return result|{"reason":"no_exact_city_evidence"}
    return result|{"status":"review_candidate","proposed":candidate,"source_url":evidence["source_url"],"source_version":evidence["source_version"],"snapshot_sha256":digest(row),"unresolved_fields":[f for f in fields if f not in candidate]}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--coverage",type=Path,help="Print a read-only aggregate baseline; no candidate inference")
    parser.add_argument("--snapshot",type=Path)
    parser.add_argument("--evidence",type=Path)
    parser.add_argument("--evidence-sha256")
    args=parser.parse_args()
    if args.coverage:
        if args.snapshot or args.evidence or args.evidence_sha256:parser.error("Choose coverage or snapshot mode")
        coverage=json.loads(args.coverage.read_text())
        print(canonical({"mode":"aggregate-only","coverage":coverage,"review_candidates":0,"live_writes":0,"note":"No pinned per-record evidence provided; all affected records remain unresolved."}))
        return
    if not args.snapshot or not args.evidence or not args.evidence_sha256:parser.error("snapshot, evidence and pinned SHA256 are required")
    raw=args.evidence.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=args.evidence_sha256:raise ValueError("Evidence manifest digest mismatch")
    manifest=json.loads(raw)
    iso=manifest["iso_countries"]; entries=manifest["evidence"]
    if not isinstance(iso,dict) or not isinstance(entries,dict):raise ValueError("Invalid evidence manifest")
    seen=set(); reports=[]
    with args.snapshot.open(encoding="utf-8") as stream:
        for line in stream:
            if not line.strip():continue
            row=json.loads(line); key=identity(row)
            if key in seen:raise ValueError("Repeated snapshot identity")
            seen.add(key);reports.append(proposal(row,entries.get(key),iso))
    reports.sort(key=lambda x:x["identity"])
    print(canonical({"mode":"offline-review","scanned":len(reports),"review_candidates":sum(r["status"]=="review_candidate" for r in reports),"unresolved":sum(r["status"]=="unresolved" or bool(r.get("unresolved_fields")) for r in reports),"live_writes":0,"records":reports}))
if __name__=="__main__":main()
