"""Offline coverage of the dispatch runner; no real Supabase requests."""
import importlib.util
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("manual_pilot", ROOT / "scripts/run-maharera-manual-pilot.py")
PILOT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PILOT)


def fake_rest():
    def respond(req, *, timeout):
        assert timeout == 5
        assert req.full_url.startswith(PILOT.ORIGIN + "/rest/v1/properties?")
        query = parse_qs(urlsplit(req.full_url).query)
        if req.get_method() == "GET":
            assert req.data is None and "select" in query
            return io.BytesIO(b"[]")
        assert req.get_method() == "POST"
        assert query["on_conflict"] == ["rera_id"]
        assert "resolution=merge-duplicates" in req.get_header("Prefer")
        return io.BytesIO(json.dumps([{"rera_id": row["rera_id"]} for row in json.loads(req.data)]).encode())
    return Mock(side_effect=respond)


class ManualPilotTests(unittest.TestCase):
    def test_tracked_inputs_and_default(self):
        self.assertEqual(len(PILOT.load_registry_csv(PILOT.reviewed_csv(PILOT.PILOT_PATH), "")[0]), 25)
        for unsafe in ("https://example.com/rows.csv", "data/maharera/../outside.csv", "/tmp/rows.csv"):
            with self.assertRaises(ValueError):
                PILOT.reviewed_csv(unsafe)
        workflow = (ROOT / ".github/workflows/gth-maharera-import.yml").read_text()
        self.assertIn("default: " + PILOT.PILOT_PATH, workflow)
        self.assertIn("default: true", workflow)
        self.assertNotIn("dry_run_run_id", workflow)

    def run_import(self, path, *, write=False, tracked=True, rest=None):
        if rest is None:
            rest = fake_rest()
        with TemporaryDirectory() as tmp:
            report = Path(tmp) / "summary"
            env = {"SUPABASE_URL": PILOT.ORIGIN, "SUPABASE_SERVICE_ROLE_KEY": "test-only",
                   "GITHUB_STEP_SUMMARY": str(report)}
            client = PILOT.Registry(PILOT.ORIGIN, "test-only", open_request=rest)
            with patch.dict("os.environ", env, clear=True), patch.object(PILOT, "Registry", return_value=client):
                if tracked:
                    status = PILOT.main([str(path), *(["--commit"] if write else [])])
                else:
                    with patch.object(PILOT, "reviewed_csv", return_value=path):
                        status = PILOT.main([str(path), *(["--commit"] if write else [])])
            return status, report.read_text(), rest

    def test_default_dry_run_is_get_only(self):
        result, report, requests = self.run_import(PILOT.PILOT_PATH)
        self.assertEqual(result, 0)
        self.assertEqual([call.args[0].get_method() for call in requests.call_args_list], ["GET"])
        self.assertIn("Total: 25", report)
        self.assertIn("Upserted: 0", report)

    def test_large_import_uses_bounded_batches_and_quarantines_bad_rows(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "larger.csv"
            path.write_text("rera_id,project_name,promoter_name,as_of\n" +
                            "".join(f"P517{n:08},Project {n},,2026-12-17\n" for n in range(1001)) +
                            "bad,Invalid,,2026-12-17\nPR1330002500050,Junk,,2026-12-17\n")
            result, report, requests = self.run_import(path, write=True, tracked=False)
        self.assertEqual(result, 0)
        posts = [json.loads(call.args[0].data) for call in requests.call_args_list if call.args[0].get_method() == "POST"]
        self.assertEqual([len(batch) for batch in posts], [500, 500, 1])
        self.assertIsNone(posts[0][0]["developer"])
        self.assertNotIn("last_verified_at", posts[0][0])
        for line in ("Total: 1003", "Valid: 1001", "Quarantined: 2", "Upserted: 1001", "Failed: 0"):
            self.assertIn(line, report)

    def test_merge_keeps_existing_slug_verification_and_blank_promoter(self):
        row = {"rera_id": "P51700000001", "title": "New registry title", "snapshot_date": "2026-12-17"}
        current = dict.fromkeys((*PILOT.OPTIONAL, *PILOT.PRESERVE))
        current.update(slug="existing-slug", verified=True, source_type="registry", developer="Existing developer")
        payload = PILOT.write_payload(row, current)
        self.assertEqual(payload["title"], "New registry title")
        self.assertEqual(payload["slug"], "existing-slug")
        self.assertIs(payload["verified"], True)
        self.assertEqual(payload["developer"], "Existing developer")
        self.assertNotIn("official_source_url", payload)

    def test_timeout_retries_identical_payload_at_most_twice(self):
        row = {"rera_id": "P51700000001"}
        rest = Mock(side_effect=[TimeoutError(), TimeoutError(), io.BytesIO(json.dumps([row]).encode())])
        client = PILOT.Registry(PILOT.ORIGIN, "test-only", open_request=rest)
        with patch.object(PILOT.time, "sleep") as sleep:
            client.upsert([row])
        self.assertEqual(rest.call_count, 3)
        self.assertEqual(len({call.args[0].data for call in rest.call_args_list}), 1)
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [1, 2])

        rest = Mock(side_effect=TimeoutError())
        with patch.object(PILOT.time, "sleep"), self.assertRaisesRegex(RuntimeError, "timed out"):
            PILOT.Registry(PILOT.ORIGIN, "test-only", open_request=rest).upsert([row])
        self.assertEqual(rest.call_count, 3)

    def test_permanent_error_is_not_retried_and_reported_as_failed(self):
        normal = fake_rest()
        def reject(req, **kwargs):
            if req.get_method() == "POST":
                raise HTTPError(req.full_url, 400, "bad request", {}, io.BytesIO())
            return normal(req, **kwargs)

        result, report, rest = self.run_import(PILOT.PILOT_PATH, write=True, rest=Mock(side_effect=reject))
        self.assertEqual(result, 1)
        self.assertEqual(rest.call_count, 2)
        self.assertIn("Failed: 25", report)
        self.assertIn("HTTP 400", report)

    def test_partial_or_unexpected_response_fails_closed(self):
        row = {"rera_id": "P51700000001"}
        for response in (b"[]", b'[{"rera_id":"other"}]', b"{}", b"not-json"):
            registry = PILOT.Registry(PILOT.ORIGIN, "test-only",
                                      open_request=lambda *args, **kwargs: io.BytesIO(response))
            with self.assertRaises(RuntimeError):
                registry.upsert([row])

    def test_missing_url_uses_only_approved_primary_origin(self):
        rest = fake_rest()
        for origin in ("", "  ", PILOT.ORIGIN + "/"):
            registry = PILOT.Registry(origin, "test-only", open_request=rest)
            self.assertEqual(registry.existing([{"rera_id": "P51700000001"}]), {})
        self.assertEqual(rest.call_count, 3)

    def test_missing_key_still_fails_before_request(self):
        rest = fake_rest()
        for key in (None, "", " "):
            with self.assertRaisesRegex(ValueError, "SUPABASE_SERVICE_ROLE_KEY is required"):
                PILOT.Registry("", key, open_request=rest)
        rest.assert_not_called()

    def test_invalid_origin_rejected_before_request(self):
        rest = fake_rest()
        with self.assertRaises(ValueError):
            PILOT.Registry("https://other.supabase.co", "test-only", open_request=rest)
        rest.assert_not_called()


if __name__ == "__main__":
    unittest.main()
