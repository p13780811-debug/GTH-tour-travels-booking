from contextlib import closing
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest

from d1_stage import ATTRACTIONS, build
from reconcile import compare


class ReconciliationTest(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        folder = Path(tmp.name) / "travel"
        self.rows = []
        for key in ["node/1", "node/11", "node/2"]:
            row = dict(source_id=key, is_public=True, is_community_directory=True,
                       city="Mumbai", name="Example", country_code="IN")
            self.rows.append(tuple(row.get(k) for k in ATTRACTIONS))
        build("attractions", self.rows, 3, folder)
        self.db = folder / "restored.db"
        with closing(sqlite3.connect(self.db)) as conn:
            conn.executescript((folder / "import.sql").read_text())

    def test_matches_and_preserves_data(self):
        before = self.db.read_bytes()
        self.assertEqual(compare("attractions", self.rows, self.db), 3)
        self.assertEqual(before, self.db.read_bytes())

    def test_reject_drift_and_duplicates(self):
        changed = list(self.rows[1])
        changed[ATTRACTIONS.index("name")] = "Changed"
        for rows in [self.rows[:1], self.rows + self.rows[:1],
                     [self.rows[0], self.rows[0], self.rows[2]],
                     [self.rows[0], tuple(changed), self.rows[2]]]:
            with self.assertRaises(ValueError):
                compare("attractions", rows, self.db)
