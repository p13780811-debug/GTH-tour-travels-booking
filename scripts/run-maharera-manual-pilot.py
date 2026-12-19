"""Manual GitHub Actions adapter for the existing MahaRERA CSV importer."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src/app/real-estate/services"))
from rera_csv_import import UNIQUE_RERA_SQL, load_registry_csv, plan_snapshot_pilot  # noqa: E402
from rera_import import insert_registry_batch  # noqa: E402

PROJECT = "dqprqjmhxjnrllczqyhz"
ORIGIN = f"https://{PROJECT}.supabase.co"
PILOT_PATH = "data/maharera/pilots/askrera-thane-raigad-2026-12-17-pilot-25.csv"
PILOT_SHA = "61b3e383bdec55537daa0aeacdeca3330f553f9b2da99e768a080167076b2c41"
READ_SIZE = 100
WRITE_SECONDS = 5


def reviewed_csv(value):
    if not re.fullmatch(r"data/maharera/[A-Za-z0-9_/-]+[.]csv", value):
        raise ValueError("Choose a tracked .csv under data/maharera; external URLs are not accepted")
    path = ROOT / value
    if not path.is_file() or path.resolve() != path:
        raise ValueError("CSV must be a regular repository file, not a symlink")
    subprocess.run(["git", "ls-files", "--error-unmatch", "--", value], cwd=ROOT,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    return path


def approved_input(value, *, write):
    path = reviewed_csv(value)
    pinned = value == PILOT_PATH
    if write and not pinned:
        raise ValueError("Write mode is restricted to the approved 25-row file")
    records, rejects, _ = load_registry_csv(path, "", expected_sha256=PILOT_SHA if pinned else None)
    if rejects or not records or not all(row.get("snapshot_date") for row in records):
        raise ValueError("CSV must be a snapshot with zero rejected rows")
    if pinned and (len(records) != 25 or not all(row.get("snapshot_status") in
            {"ongoing", "ongoing_extended"} for row in records)):
        raise ValueError("The approved pilot must contain exactly 25 ongoing rows")
    return records


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def existing_ids(rows, key, *, request=None):
    # Only GET, only the allowlisted primary endpoint, no redirect or retries.
    request = request or build_opener(NoRedirect()).open
    requested = [row["rera_id"] for row in rows]
    existing = set()
    for start in range(0, len(requested), READ_SIZE):
        ids = requested[start:start + READ_SIZE]
        query = urlencode({"select": "rera_id", "rera_id": "in.(" + ",".join(ids) + ")", "limit": len(ids) + 1})
        req = Request(f"{ORIGIN}/rest/v1/properties?{query}", method="GET",
                      headers={"apikey": key, "Authorization": "Bearer " + key, "Accept-Profile": "public"})
        try:
            with request(req, timeout=5) as response:
                payload = json.load(response)
            values = [record["rera_id"] for record in payload] if isinstance(payload, list) else []
            if not isinstance(payload, list) or len(values) != len(set(values)) or not set(values) <= set(ids):
                raise ValueError("Unexpected result")
        except Exception:
            raise RuntimeError("Read-only properties.rera_id check failed; no blind retry") from None
        existing.update(values)
    return existing


def verify_unique_index(dsn):
    """An HTTPS service key cannot inspect pg_catalog; verify exact index before any write."""
    if not dsn:
        raise RuntimeError("Commit requires MAHARERA_PILOT_READONLY_DATABASE_URL for the exact unique-index check")
    try:
        import psycopg
        from psycopg.conninfo import conninfo_to_dict
        parsed = urlsplit(dsn)
        cfg = conninfo_to_dict(dsn)
        host = cfg.get("host", "")
        user = cfg.get("user", "")
        expected_host = host == f"db.{PROJECT}.supabase.co"
        pooler_host = re.fullmatch(r"aws-[0-9]+-[a-z0-9-]+[.]pooler[.]supabase[.]com", host)
        if (parsed.scheme not in {"postgres", "postgresql"} or parsed.query or parsed.fragment or
                set(cfg) - {"user", "password", "dbname", "host", "port"} or
                cfg.get("port", "5432") != "5432" or cfg.get("dbname") != "postgres" or
                not cfg.get("password") or not user or user == "postgres" or user == f"postgres.{PROJECT}" or
                not (expected_host or (pooler_host and user.endswith("." + PROJECT)))):
            raise ValueError("Unknown DB endpoint or role")
        with psycopg.connect(**cfg, autocommit=True, connect_timeout=5, sslmode="verify-full",
                             sslrootcert="/etc/ssl/certs/ca-certificates.crt") as db:
            db.execute("BEGIN READ ONLY")
            db.execute("SET LOCAL statement_timeout = '5s'")
            if db.execute(UNIQUE_RERA_SQL).fetchone() != (True,):
                raise ValueError("Missing unique index")
            if db.execute("""SELECT NOT (rolsuper OR rolbypassrls) AND
                NOT has_table_privilege(current_user, 'public.properties', 'INSERT,UPDATE,DELETE,TRUNCATE')
                FROM pg_catalog.pg_roles WHERE rolname=current_user""").fetchone() != (True,):
                raise ValueError("Role is not read-only")
            db.execute("ROLLBACK")
    except Exception:
        raise RuntimeError("Primary read-only PostgreSQL unique-index preflight failed") from None


def once(client, pending):
    def deadline(_signum, _frame):
        raise TimeoutError("Pilot write exceeded its five-second deadline")

    if signal.getitimer(signal.ITIMER_REAL) != (0.0, 0.0):
        raise RuntimeError("Active process timer: pilot did not send a request")
    original = signal.signal(signal.SIGALRM, deadline)
    try:
        signal.setitimer(signal.ITIMER_REAL, WRITE_SECONDS)
        return insert_registry_batch(client, pending, approved_snapshot_pilot=True)
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)
        signal.signal(signal.SIGALRM, original)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("csv")
    parser.add_argument("--commit", action="store_true")
    args = parser.parse_args()
    rows = approved_input(args.csv, write=args.commit)
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if os.getenv("SUPABASE_URL", "").rstrip("/") != ORIGIN or not key:
        raise RuntimeError("Existing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must point to primary")
    before = existing_ids(rows, key)
    pending, skipped = plan_snapshot_pilot(rows, before)
    print(json.dumps({"accepted": len(rows), "rejected": 0, "existing": skipped, "missing": len(pending),
                      "schema": "public.properties.rera_id", "mode": "commit" if args.commit else "read-only"}), flush=True)
    if not args.commit or not pending:
        return
    if os.getenv("GTH_MAHARERA_OWNER_WRITE") != "true":
        raise RuntimeError("Owner write gate not present")
    verify_unique_index(os.getenv("MAHARERA_PILOT_READONLY_DATABASE_URL"))
    from supabase import create_client

    failed = False
    inserted = None
    try:
        inserted = once(create_client(ORIGIN, key), pending)
    except Exception:
        failed = True
        print("Write outcome uncertain; verifying exact IDs read-only. No retry.", flush=True)
    after = existing_ids(rows, key)
    missing = len(rows) - len(after)
    print(json.dumps({"inserted_reported": inserted, "increase_in_present": len(after - before),
                      "already_present_before": skipped, "missing": missing}), flush=True)
    if failed or missing:
        raise RuntimeError("Pilot did not return a clean verified result; do not retry blindly")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, RuntimeError, subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))
