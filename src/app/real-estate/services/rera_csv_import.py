"""Production-safe MahaRERA CSV importer. Dry-run is the default."""

import argparse
import csv
from datetime import date, datetime
from zoneinfo import ZoneInfo
import json
import hashlib
import io
import os
import re
import signal
import subprocess
import time
import sys
from pathlib import Path
from urllib.parse import urlparse

from rera_import import MAHARERA_SEARCH_URL, insert_registry_batch, registry_payload
from rera_table import parse_table, valid_maharera_id

MAX_FILE_BYTES = 10 * 1024 * 1024
MAX_ROWS = 100_000
MAX_BATCH_SIZE = 200
MAX_REJECTION_DETAILS = 50
MAX_RERA_SAMPLE = 20
DAILY_LIMIT = 100
SNAPSHOT_PILOT_LIMIT = 25
SNAPSHOT_PILOT_WRITE_SECONDS = 5
MIN_BATCH_DELAY_SECONDS = 10
IST = ZoneInfo('Asia/Kolkata')
DAILY_DISTRICTS = ("Mumbai Suburban", "Mumbai City", "Thane", "Pune")

SENSITIVE_HEADER_TOKENS = {
    "pan",
    "aadhaar",
    "aadhar",
    "email",
    "bank",
    "account",
    "ifsc",
    "password",
    "token",
    "secret",
}


def _normalize_header(value):
    return " ".join(value.lower().replace("_", " ").replace("-", " ").split())


def sensitive_headers(headers):
    found = []
    for header in headers:
        normalized = _normalize_header(header)
        if any(token in normalized.split() for token in SENSITIVE_HEADER_TOKENS):
            found.append(header)
    return found


def _matches_expected_city(record, expected_city):
    target = expected_city.strip().lower()
    if target in {"raigad", "raigarh"}:
        return record.get("district", "").strip().casefold() in {"raigad", "raigarh"}
    candidates = [record.get("city", ""), record.get("location", ""), record.get("district", "")]
    return any(target in value.lower() for value in candidates if isinstance(value, str))


def load_registry_csv(path, expected_city, *, expected_sha256=None):
    csv_path = Path(path)
    if csv_path.is_symlink():
        raise ValueError('Symlink CSV input not permitted')
    if not csv_path.is_file():
        raise ValueError("CSV file does not exist")
    if csv_path.stat().st_size > MAX_FILE_BYTES:
        raise ValueError("CSV file exceeds the import size limit")

    accepted = []
    rejected = []
    seen = set()

    if expected_sha256:
        with csv_path.open("rb") as source:
            data=source.read(MAX_FILE_BYTES + 1)
        if len(data)>MAX_FILE_BYTES or hashlib.sha256(data).hexdigest()!=expected_sha256:
            raise ValueError("Snapshot CSV SHA-256 does not match approval")
        source_handle=io.StringIO(data.decode("utf-8-sig"),newline="")
    else:
        source_handle=csv_path.open("r",encoding="utf-8-sig",newline="")
    with source_handle as handle:
        reader = csv.reader(handle)
        try:
            headers = next(reader)
        except StopIteration as exc:
            raise ValueError("CSV file is empty") from exc

        if not headers or any(not isinstance(header, str) for header in headers):
            raise ValueError("CSV headers are invalid")

        sensitive = sensitive_headers(headers)
        is_snapshot = any(_normalize_header(h) == "as of" for h in headers)

        for line_number, row in enumerate(reader, start=2):
            if line_number - 1 > MAX_ROWS:
                raise ValueError("CSV row count exceeds the import limit")

            try:
                record = parse_table(headers, [row])[0]

                if expected_city and not _matches_expected_city(record, expected_city):
                    raise ValueError("Registry row is outside the expected city")

                if record.get("state") and record["state"].strip().lower() != "maharashtra":
                    raise ValueError("Registry row is outside Maharashtra")

                if is_snapshot:
                    # Snapshot date is retained as input evidence, never as a verification date.
                    stamp = record.get("snapshot_date", "")
                    if record.get("taluka") and not record.get("location"):
                        record["location"] = record["taluka"]
                    try:
                        if date.fromisoformat(stamp).isoformat() != stamp:
                            raise ValueError
                    except ValueError:
                        raise ValueError("Invalid registry snapshot date") from None
                else:
                    if expected_city:
                        record["city"] = expected_city.strip()
                    record["official_source_url"] = MAHARERA_SEARCH_URL
                payload = registry_payload(record)

                if payload["rera_id"] in seen:
                    raise ValueError("Duplicate RERA ID in CSV")

                seen.add(payload["rera_id"])
                accepted.append(record)
            except ValueError as exc:
                rejected.append({"line": line_number, "reason": str(exc)})

    if not accepted:
        raise ValueError("CSV contains no importable registry rows")

    return accepted, rejected, sensitive


def _project_ref_from_url(url):
    host = urlparse(url).hostname or ""
    suffix = ".supabase.co"
    return host[: -len(suffix)] if host.endswith(suffix) else ""


UNIQUE_RERA_SQL = """
SELECT EXISTS (
  SELECT 1 FROM pg_catalog.pg_index i
  JOIN pg_catalog.pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=i.indkey[0]
  WHERE i.indrelid=to_regclass('public.properties') AND a.attname='rera_id'
  AND i.indisunique AND i.indisvalid AND i.indisready AND i.indimmediate
  AND i.indnkeyatts=1 AND i.indpred IS NULL AND i.indexprs IS NULL
);
"""


def _pilot_preflight_from_checkout(expected_ref, *, records=None):
    # The stand-alone preflight runs before the write path imports backend/config.py.
    # Read the same operator-managed checkout config without overriding injected env.
    from dotenv import load_dotenv

    repo_root = Path(__file__).resolve().parents[4]
    load_dotenv(repo_root / ".env.local", override=False)
    return preflight_registry_target(os.environ.get("NEXT_PUBLIC_SUPABASE_URL"), expected_ref, records=records)


def preflight_registry_target(api_url, expected_ref, *, records=None, run=subprocess.run):
    if not isinstance(expected_ref, str) or not re.fullmatch(r"[a-z0-9]{20}", expected_ref):
        raise RuntimeError("Provide the approved Supabase project ref")
    api = urlparse(api_url or "")
    if (api.scheme, api.netloc, api.path, api.query, api.fragment) != (
        "https", expected_ref + ".supabase.co", "", "", ""
    ):
        if (api.scheme, api.netloc, api.path, api.query, api.fragment) != (
            "https", expected_ref + ".supabase.co", "/", "", ""
        ):
            raise RuntimeError("Cloudflare API URL does not match the approved project ref")
    direct_host = "db." + expected_ref + ".supabase.co"
    host = os.environ.get("PGHOST", "")
    role = os.environ.get("PGUSER", "")
    pooler = records is not None
    pooler = pooler and bool(re.fullmatch(r"aws-[0-9]+-[a-z0-9-]+[.]pooler[.]supabase[.]com", host))
    if host != direct_host and not (pooler and role.endswith("." + expected_ref)):
        raise RuntimeError("Read-only PostgreSQL host does not match the approved project ref")
    sql = UNIQUE_RERA_SQL
    if records is not None:
        ids = [row["rera_id"] for row in records]
        if len(ids) != len(set(ids)) or not 1 <= len(ids) <= SNAPSHOT_PILOT_LIMIT or not all(
            valid_maharera_id(value) for value in ids
        ):
            raise ValueError("Invalid snapshot pilot IDs")
        id_list = ",".join("'" + value + "'" for value in ids)
        sql += """
SELECT NOT (rolsuper OR rolbypassrls) AND
       NOT has_table_privilege(current_user, 'public.properties', 'INSERT,UPDATE,DELETE,TRUNCATE')
FROM pg_catalog.pg_roles WHERE rolname=current_user;
"""
        sql += f"SELECT count(*) FROM public.properties WHERE rera_id IN ({id_list});"
    env = {key: os.environ[key] for key in ("PATH","HOME","PGUSER","PGPASSFILE","PGSSLROOTCERT") if key in os.environ}
    env.update(PGHOST=host, PGPORT="5432", PGDATABASE="postgres", PGSSLMODE="verify-full",
               PGCONNECT_TIMEOUT="5", PGOPTIONS="-c default_transaction_read_only=on -c statement_timeout=5000")
    args = ["psql","-XAtw","-v","ON_ERROR_STOP=1"]
    if pooler or records is not None:
        # Supavisor may not forward arbitrary startup options. Set them in the transaction.
        env.pop("PGOPTIONS", None)
        args += ["-q", "-c", "BEGIN READ ONLY; SET LOCAL statement_timeout='5s';"]
    args += ["-c", sql]
    if pooler or records is not None:
        args += ["-c", "COMMIT;"]
    try:
        output = run(args, env=env,capture_output=True,text=True,timeout=12,check=True).stdout
    except (OSError, subprocess.SubprocessError):
        raise RuntimeError("Could not verify the unique index with the read-only PostgreSQL login") from None
    results = output.strip().splitlines()
    if not results or results[0] != "t":
        raise RuntimeError("No usable non-partial UNIQUE index on properties.rera_id; blocked")
    summary = {"project_ref":expected_ref, "masked_db_host":"db."+expected_ref[:4]+"…"+expected_ref[-4:]+".supabase.co",
               "binding":"NEXT_PUBLIC_SUPABASE_URL","unique_rera_id":True,"mode":"read-only"}
    if records is not None:
        if len(results) != 3 or results[1] != "t" or not results[2].isdigit():
            raise RuntimeError("Pilot requires a non-writing PostgreSQL role and successful ID check")
        present = int(results[2])
        if not 0 <= present <= len(records):
            raise RuntimeError("Pilot ID count is invalid")
        summary.update(accepted=len(records), rejected=0, present=present, missing=len(records)-present)
    return summary


def plan_snapshot_pilot(records, existing_ids):
    if any(not valid_maharera_id(item) for item in existing_ids):
        raise ValueError("Invalid ID in existing-ID list")
    existing = set(existing_ids)
    pending = [row for row in records if row["rera_id"] not in existing]
    return pending, len(records)-len(pending)


def _write_snapshot_pilot(client, records):
    # Bound the whole write attempt, not just individual socket operations.
    # A client timeout cannot tell us whether the transaction already committed.
    timer = getattr(signal, "ITIMER_REAL", None)
    alarm = getattr(signal, "SIGALRM", None)
    if timer is None or alarm is None or not hasattr(signal, "setitimer"):
        raise RuntimeError("Pilot requires a POSIX wall-clock timer; no write attempted")
    if signal.getitimer(timer) != (0.0, 0.0):
        raise RuntimeError("Existing process timer prevents pilot deadline; no write attempted")

    def timed_out(_signum, _frame):
        raise TimeoutError("Pilot write exceeded the 5-second deadline")

    handler = signal.signal(alarm, timed_out)
    try:
        signal.setitimer(timer, SNAPSHOT_PILOT_WRITE_SECONDS)
        return insert_registry_batch(client, records, approved_snapshot_pilot=True)
    except Exception:
        raise RuntimeError(
            "Pilot write outcome unknown; verify these IDs read-only and do not retry"
        ) from None
    finally:
        signal.setitimer(timer, 0)
        signal.signal(alarm, handler)


def commit_batches(records, batch_size, expected_project_ref, *, snapshot_pilot=False):
    if not 1 <= batch_size <= MAX_BATCH_SIZE:
        raise ValueError(f"Batch size must be between 1 and {MAX_BATCH_SIZE}")

    if any("snapshot_date" in row for row in records):
        if not snapshot_pilot:
            raise RuntimeError("Third-party snapshot is dry-run only; no database write performed")
        if not 1 <= len(records) <= SNAPSHOT_PILOT_LIMIT or not all(
            row.get("snapshot_date") and row.get("snapshot_status") in {"ongoing","ongoing_extended"}
            for row in records
        ):
            raise RuntimeError("Pilot requires a curated snapshot of up to 25 ongoing records")

    if snapshot_pilot and len(records) > batch_size:
        raise ValueError("Snapshot pilot must fit in one write batch")

    repo_root = Path(__file__).resolve().parents[4]
    backend_dir = repo_root / "backend"
    if str(backend_dir) not in sys.path:
        sys.path.insert(0, str(backend_dir))

    from config import require_ingestion_settings
    from supabase import create_client

    url, key = require_ingestion_settings()
    actual_project_ref = _project_ref_from_url(url)

    if not expected_project_ref or actual_project_ref != expected_project_ref:
        raise RuntimeError("Supabase project reference does not match the explicitly approved target")

    if snapshot_pilot:
        print(json.dumps(preflight_registry_target(url, expected_project_ref, records=records)))

    client = create_client(url, key)
    if snapshot_pilot:
        return _write_snapshot_pilot(client, records)

    inserted = 0

    for start in range(0, len(records), batch_size):
        if start:
            # Fixed conservative pacing, not a bot-disguise mechanism.
            time.sleep(MIN_BATCH_DELAY_SECONDS)
        try:
            inserted += insert_registry_batch(client, records[start:start + batch_size])
        except Exception as exc:
            # Fail closed: never retry writes blindly or continue after rate limiting.
            raise RuntimeError("Supabase batch failed; ingestion stopped safely") from exc

    return inserted


def select_daily_records(export_dir, district=None, limit=DAILY_LIMIT, run_date=None):
    """Select up to 100 records from an authorized refreshed CSV export.

    This deliberately does not bypass a website session, CAPTCHA or export controls.
    """
    if not isinstance(limit, int) or not 1 <= limit <= DAILY_LIMIT:
        raise ValueError("Daily limit must be between 1 and 100")
    day = run_date or datetime.now(IST).date()
    chosen = district or DAILY_DISTRICTS[(day.toordinal() - 1) % len(DAILY_DISTRICTS)]
    if chosen not in DAILY_DISTRICTS:
        raise ValueError("Unsupported district")
    # Configurable primary source plus existing local authorized fallback paths.
    # No HTTP calls: never bypass government access controls.
    repo_root = Path(__file__).resolve().parents[4]
    primary = Path(export_dir).expanduser()
    if not primary.is_absolute():
        primary = repo_root / primary
    candidates = [primary, repo_root / "data/seeds", repo_root / "data/maharera/authorized"]
    filename = chosen.lower().replace(" ", "-") + ".csv"
    export_path = None
    for candidate in candidates:
        if candidate.is_symlink() or not candidate.is_dir():
            continue
        candidate_file = candidate / filename
        if candidate_file.is_file() and not candidate_file.is_symlink():
            export_path = candidate_file
            break
    if export_path is None:
        raise ValueError("No authorized district CSV in configured/fallback paths; no write performed")
    # Repository checkout refreshes mtimes even when source records are old.
    # Do not mistake filesystem mtime for a verified publication date.
    records, rejected, sensitive = load_registry_csv(export_path, "")
    matching = [r for r in records if r.get("district", "").strip().casefold() == chosen.casefold()]
    window_count = max(1, (len(matching) + limit - 1) // limit)
    window = ((day.toordinal() - 1) // len(DAILY_DISTRICTS)) % window_count
    selected = matching[window * limit:(window + 1) * limit]
    if not selected:
        raise ValueError("No valid rows for selected district; no write performed")
    return chosen, selected, rejected, sensitive


def main(argv=None):
    parser = argparse.ArgumentParser(description="Import an authorized MahaRERA CSV export safely")
    parser.add_argument("csv_path", nargs="?")
    parser.add_argument("--daily-dir", help="Authorized CSV export directory")
    parser.add_argument("--district", choices=DAILY_DISTRICTS)
    parser.add_argument("--expected-city", default="")
    parser.add_argument("--batch-size", type=int, default=50)
    parser.add_argument("--daily-limit", type=int, default=DAILY_LIMIT)
    parser.add_argument("--commit", action="store_true")
    parser.add_argument("--snapshot-dry-run", action="store_true", help="Validate an as_of snapshot without opening a database connection")
    parser.add_argument("--expected-project-ref")
    parser.add_argument("--pilot-preflight", action="store_true", help="Verify primary DB target and unique index; no writes")
    parser.add_argument("--snapshot-pilot", action="store_true", help="Plan insert-only snapshot pilot; default is dry-run")
    parser.add_argument("--existing-rera-ids", help="Optional local newline-separated existing IDs for offline pilot comparison")
    parser.add_argument("--expected-snapshot-sha256", help="Required for a human-approved snapshot pilot commit")
    args = parser.parse_args(argv)

    if args.pilot_preflight:
        if any((args.daily_dir,args.commit,args.snapshot_dry_run,args.snapshot_pilot,args.existing_rera_ids)):
            parser.error("--pilot-preflight is a standalone read-only check")
        records = None
        if args.csv_path:
            if not re.fullmatch(r"[a-f0-9]{64}", args.expected_snapshot_sha256 or ""):
                parser.error("Snapshot preflight requires the approved CSV SHA-256")
            records, rejected, _ = load_registry_csv(args.csv_path, args.expected_city, expected_sha256=args.expected_snapshot_sha256)
            if rejected or not 1 <= len(records) <= SNAPSHOT_PILOT_LIMIT or not all(
                row.get("snapshot_date") and row.get("snapshot_status") in {"ongoing", "ongoing_extended"} for row in records
            ):
                parser.error("Snapshot preflight requires up to 25 curated ongoing records and zero rejects")
        print(json.dumps(_pilot_preflight_from_checkout(args.expected_project_ref, records=records)))
        return 0
    if args.snapshot_pilot and (args.daily_dir or args.snapshot_dry_run):
        parser.error("--snapshot-pilot is separate from daily and snapshot dry-run modes")
    if args.existing_rera_ids and (not args.snapshot_pilot or args.commit):
        parser.error("--existing-rera-ids is only for the offline pilot plan")
    if args.snapshot_pilot and args.commit and not re.fullmatch(r"[a-f0-9]{64}",args.expected_snapshot_sha256 or ""):
        parser.error("Snapshot pilot commit requires the approved CSV SHA-256")
    if not 1 <= args.daily_limit <= DAILY_LIMIT:
        parser.error('--daily-limit must be between 1 and 100')
    if args.district and not args.daily_dir:
        parser.error('--district requires --daily-dir')
    if args.snapshot_dry_run and (args.commit or args.daily_dir):
        parser.error("--snapshot-dry-run cannot be combined with writes or the daily schedule")
    if args.daily_dir:
        if args.csv_path or args.expected_city:
            parser.error("--daily-dir cannot be combined with csv_path or --expected-city")
        chosen_district, records, rejected, sensitive = select_daily_records(args.daily_dir, args.district, args.daily_limit)
    else:
        if not args.csv_path or (not args.expected_city and not (args.snapshot_dry_run or args.snapshot_pilot)):
            parser.error("csv_path and --expected-city are required for normal CSV imports")
        chosen_district = None
        records, rejected, sensitive = load_registry_csv(args.csv_path, args.expected_city,
            expected_sha256=args.expected_snapshot_sha256 if args.snapshot_pilot and args.commit else None)
        if (args.snapshot_dry_run or args.snapshot_pilot) and not all("snapshot_date" in row for row in records):
            parser.error("--snapshot-dry-run requires a valid as_of snapshot")

    if args.snapshot_pilot and args.commit:
        if rejected or not 1 <= len(records) <= SNAPSHOT_PILOT_LIMIT:
            parser.error("Approved pilot must be a curated CSV with at most 25 accepted rows and zero rejects")
    skipped = None
    if args.existing_rera_ids:
        id_file=Path(args.existing_rera_ids)
        if id_file.is_symlink() or not id_file.is_file() or id_file.stat().st_size > MAX_FILE_BYTES:
            parser.error("Invalid existing ID file")
        pending, skipped=plan_snapshot_pilot(records,[x.strip() for x in id_file.read_text(encoding="utf-8").splitlines() if x.strip()])

    summary = {
        "mode": "commit" if args.commit else "dry-run",
        "district": chosen_district,
        "source": "third_party_snapshot" if (args.snapshot_dry_run or args.snapshot_pilot) else "authorized_csv_export",
        **({"snapshot_dates": sorted({row["snapshot_date"] for row in records})} if (args.snapshot_dry_run or args.snapshot_pilot) else {}),
        **({"already_present":skipped,"would_insert":len(pending),"would_update":0} if skipped is not None else {}),
        "freshness": "not-asserted; file modified time is not provenance",
        "accepted": len(records),
        "rejected": len(rejected),
        "sensitive_columns_discarded": sensitive,
        "rera_id_sample": [row["rera_id"] for row in records[:MAX_RERA_SAMPLE]],
        "rejections": rejected[:MAX_REJECTION_DETAILS],
        "rejections_truncated": len(rejected) > MAX_REJECTION_DETAILS,
    }

    if args.commit:
        if not args.expected_project_ref:
            parser.error("--expected-project-ref is required with --commit")

        inserted = commit_batches(records, args.batch_size, args.expected_project_ref, snapshot_pilot=args.snapshot_pilot)
        summary["inserted"] = inserted
        summary["already_present"] = len(records) - inserted

    print(json.dumps(summary, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
