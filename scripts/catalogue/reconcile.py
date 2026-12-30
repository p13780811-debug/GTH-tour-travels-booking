"""Compare fresh read-only source projections with a restored D1 export. No deletes."""
import argparse
from itertools import zip_longest
import json
import os
from pathlib import Path
import sqlite3
from contextlib import closing

from d1_stage import SOURCES, normalize, snapshot, verify


def compare(dataset, source_rows, restored):
    """Both sides sort by the unique text key using byte order."""
    fields = SOURCES[dataset][1]
    previous = None
    count = 0
    with closing(sqlite3.connect(Path(restored).resolve().as_uri() + "?mode=ro", uri=True)) as db:
        db.execute("PRAGMA trusted_schema=OFF")
        db.execute("PRAGMA query_only=ON")
        db.execute("BEGIN")
        sql = f"SELECT {','.join(fields)} FROM stage_{dataset} ORDER BY {fields[0]} COLLATE BINARY"
        for source, target in zip_longest(source_rows, db.execute(sql)):
            if source is None or target is None:
                raise ValueError("Row count changed")
            row = normalize(dataset, source)
            if previous is not None and previous >= row[0]:
                raise ValueError("Duplicate or unordered source keys")
            if row != target:
                raise ValueError("Source projection differs from restored data")
            previous = row[0]
            count += 1
    if not count:
        raise ValueError("No rows")
    return count


def reconcile(dataset, folder, restored):
    manifest = json.loads((folder / "manifest.json").read_text())
    if manifest.get("dataset") != dataset:
        raise ValueError("Unexpected dataset")
    verified = verify(folder, restored)
    sources = [dataset.upper() + "_READ_DSN"]
    if dataset == "attractions":
        sources.append("CORE_ATTRACTIONS_READ_DSN")
        if os.environ[sources[0]] == os.environ[sources[1]]:
            raise ValueError("Distinct travel and core connections required")
    for key in sources:
        with closing(snapshot(dataset, dsn_env=key)) as rows:
            if compare(dataset, rows, restored) != verified["rows"]:
                raise ValueError("Row count changed")
    return {"dataset": dataset, "matched_public_rows": verified["rows"],
            "connections_checked": len(sources), "source_writes": 0}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", choices=SOURCES)
    parser.add_argument("folder", type=Path)
    parser.add_argument("restored", type=Path)
    args = parser.parse_args()
    try:
        print(json.dumps(reconcile(args.dataset, args.folder, args.restored)))
    except Exception as exc:
        raise SystemExit("Reconciliation blocked: " + type(exc).__name__) from None
