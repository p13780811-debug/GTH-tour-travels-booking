from pathlib import Path
import sqlite3
import tempfile
import unittest

from d1_stage import ATTRACTIONS, REGISTRY, build, verify


class StageTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.folder = Path(work.name) / "stage"
        self.a = {"source_id": "node/1", "is_public": True, "name": "O'Brien; मुंबई\nPark"}
        self.p = {"slug": "sample", "state": "Maharashtra", "source_type": "registry",
                  "ingestion_source": "MahaRERA", "rera_id": "P00000000001"}

    def rows(self, data, fields):
        return [tuple(data.get(k) for k in fields)]

    def test_roundtrip_and_tamper(self):
        for name, data, fields in (("registry", self.p, REGISTRY), ("attractions", self.a, ATTRACTIONS)):
            folder = self.folder.with_name(name)
            build(name, self.rows(data, fields), 1, folder)
            path = folder / "restored.db"
            db = sqlite3.connect(path)
            db.executescript((folder/"import.sql").read_text())
            self.assertEqual(verify(folder, path)["rows"], 1)
            db.execute(f"UPDATE stage_{name} SET city='changed'")
            db.commit()
            db.close()
            with self.assertRaises(ValueError):
                verify(folder, path)

    def test_duplicate_and_incomplete(self):
        rows = self.rows(self.a, ATTRACTIONS)
        with self.assertRaises(sqlite3.IntegrityError):
            build("attractions", rows * 2, 2, self.folder)
        with self.assertRaises(ValueError):
            build("attractions", rows, 2, self.folder)
        self.assertFalse(self.folder.exists())

    def test_research_only(self):
        self.assertEqual(REGISTRY, (
            "slug title rera_id developer builder_name city district completion_date "
            "registration_date status source_type ingestion_source last_verified_at "
            "state taluka village location pin_code lat lng").split())
        build("registry", self.rows(self.p, REGISTRY), 1, self.folder)
        for i, statement in enumerate((
            "CREATE TABLE seller_inventory (listing_id TEXT)",
            "ALTER TABLE stage_registry ADD COLUMN plan_tier TEXT",
            "CREATE VIEW lead_form AS SELECT slug FROM stage_registry",
        )):
            path = self.folder / f"snapshot{i}.db"
            db = sqlite3.connect(path)
            db.executescript((self.folder/"import.sql").read_text())
            db.execute(statement)
            db.close()
            with self.assertRaises(ValueError):
                verify(self.folder, path)

    def test_scope(self):
        self.assertFalse(set(REGISTRY) & {"phone","email","raw_json","registry_evidence"})
        for change in ({"state":"Gujarat"}, {"rera_id":"invalid"}, {"status":"archived"}, {"source_type":"inventory"}):
            with self.assertRaises(ValueError):
                build("registry", self.rows(self.p | change, REGISTRY), 1, self.folder)
        with self.assertRaises(ValueError):
            build("attractions", self.rows(self.a | {"is_public":False}, ATTRACTIONS), 1, self.folder)
        self.assertFalse(self.folder.exists())
