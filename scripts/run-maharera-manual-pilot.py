"""Manual REST adapter for tracked MahaRERA snapshots; no writes by default."""

import argparse
import csv
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src/app/real-estate/services"))
from rera_csv_import import load_registry_csv  # noqa: E402
from rera_import import registry_payload  # noqa: E402

ORIGIN = "https://dqprqjmhxjnrllczqyhz.supabase.co"
PILOT_PATH = "data/maharera/pilots/askrera-thane-raigad-2026-12-17-pilot-25.csv"
READ_SIZE = 100
BATCH_SIZE = 500
TIMEOUT = 5
RETRYABLE = {408, 429, 500, 502, 503, 504}
# Preserve these on existing records instead of replacing them with insert defaults.
PRESERVE = ("slug", "verified", "source_type", "ingestion_source", "official_source_reference")
OPTIONAL = ("developer", "location", "city", "district", "taluka", "pin_code")


def reviewed_csv(value):
    if not re.fullmatch(r"data/maharera/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_.-]+[.]csv", value):
        raise ValueError("Choose a Git-tracked .csv under data/maharera; no external URLs")
    path = ROOT / value
    if not path.is_file() or path.resolve() != path:
        raise ValueError("CSV must be a regular repository file, not a symlink")
    tracked = subprocess.run(["git", "ls-files", "--error-unmatch", "--", value], cwd=ROOT,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if tracked.returncode:
        raise ValueError("CSV must be tracked in Git")
    return path


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Registry:
    def __init__(self, origin, key, *, open_request=None):
        # The primary REST URL is public configuration, not a credential.
        # GitHub returns an empty string for an unconfigured repository secret.
        origin = origin.strip() or ORIGIN
        if origin.rstrip("/") != ORIGIN:
            raise ValueError("SUPABASE_URL must target the primary project")
        if not key or not key.strip():
            raise ValueError("SUPABASE_SERVICE_ROLE_KEY is required")
        self.headers = {"apikey": key, "Authorization": "Bearer " + key, "Accept-Profile": "public"}
        self.open = open_request or build_opener(NoRedirect()).open

    def request(self, query, rows=None):
        headers = dict(self.headers)
        if rows is not None:
            headers.update({"Content-Type": "application/json", "Content-Profile": "public",
                            "Prefer": "resolution=merge-duplicates,return=representation,missing=default"})
        req = Request(f"{ORIGIN}/rest/v1/properties?{urlencode(query)}",
                      data=None if rows is None else json.dumps(rows).encode(), headers=headers)
        retries = (1, 2) if rows is not None else ()
        for delay in (*retries, None):
            try:
                with self.open(req, timeout=TIMEOUT) as response:
                    return json.load(response)
            except HTTPError as exc:
                status = exc.code
                exc.close()
                if status not in RETRYABLE or delay is None:
                    raise RuntimeError(f"Registry REST returned HTTP {status}") from None
            except (TimeoutError, ConnectionError, URLError):
                if delay is None:
                    raise RuntimeError("Registry REST connection failed or timed out") from None
            except (ValueError, OSError):
                raise RuntimeError("Registry REST response could not be confirmed") from None
            time.sleep(delay)

    def existing(self, rows, *, for_write=False):
        fields = ("rera_id", *PRESERVE, *OPTIONAL) if for_write else ("rera_id",)
        existing = {}
        for batch in batches(rows, READ_SIZE):
            ids = [row["rera_id"] for row in batch]
            result = self.request({"select": ",".join(fields), "rera_id": "in.(" + ",".join(ids) + ")",
                                   "limit": len(ids) + 1})
            existing.update(checked_rows(result, ids, fields))
        return existing

    def upsert(self, rows):
        ids = [row["rera_id"] for row in rows]
        result = self.request({"on_conflict": "rera_id", "select": "rera_id"}, rows)
        if len(checked_rows(result, ids, ("rera_id",))) != len(ids):
            raise RuntimeError("Registry REST did not confirm every RERA ID in the batch")


def batches(rows, size):
    for start in range(0, len(rows), size):
        yield rows[start:start + size]


def checked_rows(result, ids, fields):
    allowed = set(ids)
    if not isinstance(result, list):
        raise RuntimeError("Unexpected registry response")
    mapped = {}
    for row in result:
        if not isinstance(row, dict) or not all(field in row for field in fields):
            raise RuntimeError("Unexpected registry fields")
        rera_id = row["rera_id"]
        if not isinstance(rera_id, str) or rera_id not in allowed or rera_id in mapped:
            raise RuntimeError("Unexpected or duplicate RERA ID from registry")
        mapped[rera_id] = row
    return mapped


def write_payload(row, existing):
    payload = registry_payload(row)
    # Snapshot dates, official URLs, owner fields and check dates are never written.
    for field in OPTIONAL:
        payload.setdefault(field, existing.get(field) if existing else None)
    if existing:
        for field in PRESERVE:
            payload[field] = existing[field]
    return payload


def publish_summary(stats, error):
    print(json.dumps(stats), flush=True)
    if path := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(path, "a", encoding="utf-8") as summary:
            summary.write("### MahaRERA snapshot import\n\n")
            summary.writelines(f"- {name.replace('_', ' ').capitalize()}: {value}\n" for name, value in stats.items())
            if error:
                summary.write(f"\nStopped: {error}. Failed rows are unconfirmed; check with a dry run before rerunning.\n")


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("csv")
    parser.add_argument("--commit", action="store_true")
    args = parser.parse_args(argv)
    stats = dict(mode="upsert" if args.commit else "dry-run", total=0, valid=0, quarantined=0,
                 upserted=0, failed=0)
    error = None
    try:
        path = reviewed_csv(args.csv)
        try:
            rows, rejects, _ = load_registry_csv(path, "")
        except ValueError as exc:
            if str(exc) == "CSV contains no importable registry rows":
                with path.open(encoding="utf-8-sig", newline="") as source:
                    stats["total"] = stats["quarantined"] = max(0, sum(1 for _ in csv.reader(source)) - 1)
            if isinstance(exc, UnicodeError):
                raise ValueError("CSV is not valid UTF-8") from None
            raise
        stats.update(total=len(rows) + len(rejects), valid=len(rows), quarantined=len(rejects))
        if not all(row.get("snapshot_date") for row in rows):
            raise ValueError("CSV must be a MahaRERA snapshot with an as_of column")
        if rejects:
            print("Quarantined CSV records (first 20):", ", ".join(str(row["line"]) for row in rejects[:20]))
        registry = Registry(os.getenv("SUPABASE_URL", ""), os.getenv("SUPABASE_SERVICE_ROLE_KEY"))
        existing = registry.existing(rows, for_write=args.commit)
        stats.update(existing=len(existing), missing=len(rows) - len(existing))
        if args.commit:
            for batch in batches(rows, BATCH_SIZE):
                registry.upsert([write_payload(row, existing.get(row["rera_id"])) for row in batch])
                stats["upserted"] += len(batch)
    except (ValueError, RuntimeError, OSError, csv.Error) as exc:
        error = str(exc) if isinstance(exc, (ValueError, RuntimeError)) else "Could not read the CSV"
        if args.commit:
            stats["failed"] = stats["valid"] - stats["upserted"]
        print(error, file=sys.stderr)
    finally:
        publish_summary(stats, error)
    return 1 if error else 0


if __name__ == "__main__":
    sys.exit(main())
