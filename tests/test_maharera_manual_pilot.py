"""Offline tests for the standalone GitHub Actions adapter (no Supabase calls)."""

import importlib.util
import io
import json
from pathlib import Path
import sys
import time
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("manual_pilot", ROOT / "scripts/run-maharera-manual-pilot.py")
PILOT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PILOT)


class ManualPilotTests(unittest.TestCase):
    def test_approved_sample_and_non_repository_paths(self):
        records = PILOT.approved_input(PILOT.PILOT_PATH, write=True)
        self.assertEqual(len(records), 25)
        for unsafe in ("https://example.com/rows.csv", "data/maharera/../outside.csv", "/tmp/rows.csv"):
            with self.assertRaises(ValueError):
                PILOT.reviewed_csv(unsafe)
        with self.assertRaises(ValueError):
            PILOT.approved_input("data/maharera/larger.csv", write=True)

    def test_live_probe_only_gets_exact_ids_on_primary_and_chunks_large_inputs(self):
        rows = [{"rera_id": f"P517{n:08}"} for n in range(201)]
        attempts = []

        def get(req, *, timeout):
            attempts.append(req)
            self.assertEqual(req.get_method(), "GET")
            self.assertTrue(req.full_url.startswith(PILOT.ORIGIN + "/rest/v1/properties?"))
            self.assertEqual(timeout, 5)
            return io.BytesIO(b"[]")

        self.assertEqual(PILOT.existing_ids(rows, "test-only", request=get), set())
        self.assertEqual(len(attempts), 3)
        with self.assertRaisesRegex(RuntimeError, "no blind retry"):
            PILOT.existing_ids(rows[:1], "test-only",
                              request=lambda *a, **k: io.BytesIO(b'[{"rera_id":"unrequested"}]'))

    def test_dry_run_does_not_reach_write_or_pg_credentials(self):
        rows = [{"rera_id": "P51700000001"}]
        env = {"SUPABASE_URL": PILOT.ORIGIN, "SUPABASE_SERVICE_ROLE_KEY": "test-only"}
        with patch.dict("os.environ", env, clear=True), patch.object(sys, "argv", ["pilot", PILOT.PILOT_PATH]), \
                patch.object(PILOT, "approved_input", return_value=rows), \
                patch.object(PILOT, "existing_ids", return_value=set()), \
                patch.object(PILOT, "verify_unique_index") as catalog, patch.object(PILOT, "once") as write, \
                patch("sys.stdout", new_callable=io.StringIO) as out:
            PILOT.main()
        catalog.assert_not_called()
        write.assert_not_called()
        self.assertEqual(json.loads(out.getvalue())["mode"], "read-only")

    def test_write_deadline_stops_a_stalled_attempt_without_retry(self):
        with patch.object(PILOT, "WRITE_SECONDS", 0.05), \
                patch.object(PILOT, "insert_registry_batch", side_effect=lambda *a, **k: time.sleep(1)) as write:
            with self.assertRaises(TimeoutError):
                PILOT.once(None, [])
            write.assert_called_once_with(None, [], approved_snapshot_pilot=True)


if __name__ == "__main__":
    unittest.main()
