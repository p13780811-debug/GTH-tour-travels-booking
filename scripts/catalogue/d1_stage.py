"""Prepare private D1 import files. Never writes to Postgres or activates a reader."""
import argparse
import hashlib
import json
import os
import re
from pathlib import Path
import sqlite3
import tempfile

ATTRACTIONS = "source_id name category region_scope city latitude longitude source_url source_region source_license wikidata_qid is_community_directory is_public updated_at country_code country_name".split()
REGISTRY = "slug title rera_id developer builder_name city district completion_date registration_date status source_type ingestion_source last_verified_at state taluka village location pin_code lat lng".split()
SOURCES = {
    "attractions": ("gth_osm_attractions", ATTRACTIONS, "is_public IS TRUE", ["country_code,source_id","country_code,city,category", "city,category", "latitude,longitude"]),
    "registry": ("properties", REGISTRY, """source_type IN ('registry','rera')
        AND ingestion_source ILIKE '%maharera%' AND rera_id IS NOT NULL
        AND status IS DISTINCT FROM 'archived' AND lower(trim(state))='maharashtra'""",
        ["rera_id", "district,title", "city,title"]),
}


def snapshot(dataset, *, dsn_env=None):
    import psycopg
    table, cols, where, _ = SOURCES[dataset]
    dsn = os.environ[dsn_env or dataset.upper() + "_READ_DSN"]
    with psycopg.connect(dsn, sslmode="verify-full", connect_timeout=10) as conn:
        conn.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY")
        conn.execute("SET LOCAL ROLE anon")
        conn.execute("SET LOCAL TIME ZONE 'UTC'")
        with conn.cursor(name="public_catalogue") as cursor:
            cursor.itersize = 500
            cursor.execute(f"SELECT {','.join(cols)} FROM public.{table} WHERE {where} ORDER BY {cols[0]} COLLATE \"C\"")
            yield from cursor


def normalize(dataset, row):
    cols = SOURCES[dataset][1]
    data = dict(zip(cols, row, strict=True))
    if not isinstance(row[0], str) or not row[0].strip():
        raise ValueError("Missing key")
    if dataset == "attractions":
        if data["is_public"] is not True:
            raise ValueError("Hidden attraction")
    elif (data["source_type"] not in ("registry", "rera")
          or "maharera" not in (data["ingestion_source"] or "").lower()
          or (data["state"] or "").strip().lower() != "maharashtra"
          or (data["status"] or "").strip().lower() == "archived"
          or not re.fullmatch(r"P(?:[0-9]{11}|[RMCP][0-9]{13})", data["rera_id"] or "")):
        raise ValueError("Outside public registry")
    if any(isinstance(v, (list, dict, bytes)) for v in row):
        raise ValueError("Unexpected nested field")
    return tuple(None if v is None else str(int(v)) if isinstance(v, bool) else str(v) for v in row)


def fingerprint(db, table, cols):
    digest = hashlib.sha256()
    count = 0
    for row in db.execute(f"SELECT {','.join(cols)} FROM {table} ORDER BY {cols[0]} COLLATE BINARY"):
        digest.update((json.dumps(row, ensure_ascii=False, separators=(',', ':'))+'\n').encode())
        count += 1
    result = {"rows": count, "sha256": digest.hexdigest()}
    if table == "stage_attractions":
        cities = db.execute("SELECT country_code,country_name,city,records,last_source_write "
                            "FROM stage_cities ORDER BY country_code,city")
        result["city_sha256"] = hashlib.sha256(json.dumps(list(cities)).encode()).hexdigest()
    return result


def build(dataset, rows, expected, out):
    _, cols, _, indexes = SOURCES[dataset]
    table = "stage_" + dataset
    out = Path(out)
    if out.exists() or expected < 1:
        raise ValueError("Use a fresh directory and verified positive source count")
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        sql = Path(tmp) / "import.sql"
        with sqlite3.connect("") as db, sql.open('x', encoding='utf8') as stream:
            def write(statement):
                if len(statement.encode()) >= 99000:
                    raise ValueError("Statement too large")
                db.execute(statement)
                stream.write(statement + ";\n")
            write(f"CREATE TABLE {table} ({cols[0]} TEXT PRIMARY KEY NOT NULL," +
                  ",".join(c+" TEXT" for c in cols[1:]) + ")")
            for row in rows:
                values = normalize(dataset, row)
                literals = ["NULL" if v is None else "CAST(X'" + v.encode().hex() + "' AS TEXT)" for v in values]
                write(f"INSERT INTO {table} VALUES (" + ",".join(literals) + ")")
            for i, fields in enumerate(indexes):
                write(f"CREATE INDEX {table}_{i} ON {table} ({fields})")
            if dataset == "attractions":
                write("""CREATE TABLE stage_cities AS
                    SELECT country_code, MAX(country_name) AS country_name,
                      MIN(trim(city)) AS city, COUNT(*) AS records, MAX(updated_at) AS last_source_write
                    FROM stage_attractions
                    WHERE is_public='1' AND is_community_directory='1' AND country_code IS NOT NULL
                      AND length(trim(city)) BETWEEN 3 AND 80
                      AND city NOT GLOB ('*['||char(1)||'-'||char(31)||char(127)||']*')
                    GROUP BY country_code, lower(trim(city)) HAVING COUNT(*)>=2""")
                write("CREATE INDEX stage_cities_rank ON stage_cities(records DESC,city,country_code)")
            manifest = fingerprint(db, table, cols)
            if manifest["rows"] != expected:
                raise ValueError("Unexpected row count")
        db.close()
        manifest.update(dataset=dataset, fields=cols)
        (Path(tmp)/"manifest.json").write_text(json.dumps(manifest), encoding="utf8")
        Path(tmp).rename(out)
    return manifest


def verify(folder, restored):
    manifest = json.loads((Path(folder)/"manifest.json").read_text())
    dataset = manifest["dataset"]
    cols = SOURCES[dataset][1]
    db = sqlite3.connect(Path(restored).resolve().as_uri()+"?mode=ro", uri=True)
    try:
        db.execute("PRAGMA trusted_schema=OFF")
        if dataset == "registry":
            objects = db.execute(
                "SELECT type,name FROM sqlite_schema WHERE type IN ('table','view','trigger') "
                "AND name NOT GLOB 'sqlite_*'"
            ).fetchall()
            fields = [item[1] for item in db.execute("PRAGMA table_xinfo(stage_registry)")]
            if (objects != [("table", "stage_registry")] or fields != cols
                    or db.execute("PRAGMA foreign_key_list(stage_registry)").fetchone()):
                raise ValueError("Registry must be isolated and research-only")
        result = fingerprint(db, "stage_" + dataset, cols)
        if manifest != {**result, "dataset": dataset, "fields": cols}:
            raise ValueError("Snapshot mismatch")
    finally:
        db.close()
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", choices=SOURCES)
    parser.add_argument("folder", type=Path)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--expected", type=int)
    action.add_argument("--verify-restored", type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    if Path(__file__).resolve().parents[2] in args.folder.resolve().parents:
        parser.error("Keep data outside the repository")
    try:
        if args.verify_restored:
            if json.loads((args.folder/"manifest.json").read_text())["dataset"] != args.dataset:
                raise ValueError("Wrong dataset")
            print(verify(args.folder, args.verify_restored))
        else:
            print(build(args.dataset, snapshot(args.dataset), args.expected, args.folder))
    except Exception as exc:
        raise SystemExit("Catalogue check failed: " + type(exc).__name__) from None
