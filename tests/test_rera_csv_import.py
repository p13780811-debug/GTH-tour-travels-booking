import sys
import os
from unittest.mock import patch
from types import SimpleNamespace
from datetime import date, timedelta
import tempfile
import unittest
from pathlib import Path

services = Path(__file__).resolve().parents[1] / "src/app/real-estate/services"
sys.path.insert(0, str(services))

import rera_csv_import
import rera_import
import rera_table


class CsvImportTests(unittest.TestCase):
    def test_official_export_headers_map(self):
        result = rera_table.parse_table(
            ["Project_Name", "Promoter", "RERA_Number", "Location", "District", "State"],
            [["Actual Project", "Actual Promoter", "P51800000004", "Mumbai", "Mumbai Suburban", "Maharashtra"]],
        )
        self.assertEqual(result[0]["developer"], "Actual Promoter")
        self.assertEqual(result[0]["district"], "Mumbai Suburban")

    def test_navigation_row_is_rejected(self):
        with self.assertRaises(ValueError):
            rera_table.parse_table(
                ["Project_Name", "Promoter", "RERA_Number"],
                [["Sitemap FAQs Feedback", "Skip to Main Content", "P51800002451"]],
            )

    def test_sensitive_extras_never_enter_payload(self):
        payload = rera_import.registry_payload(
            {
                "title": "Actual Project",
                "rera_id": "P51800000004",
                "city": "Mumbai",
                "pan": "ABCDE1234F",
                "email": "private@example.com",
                "bank_account": "1234",
            }
        )
        self.assertNotIn("pan", payload)
        self.assertNotIn("email", payload)
        self.assertNotIn("bank_account", payload)
        self.assertEqual(payload["official_source_reference"], "P51800000004")
        self.assertFalse(payload["verified"])

    def test_untrusted_source_url_is_rejected(self):
        with self.assertRaises(ValueError):
            rera_import.registry_payload(
                {
                    "title": "Actual Project",
                    "rera_id": "P51800000004",
                    "official_source_url": "https://example.com/fake",
                }
            )

    def test_csv_rejects_navigation_and_discards_sensitive_headers(self):
        content = (
            "Project_Name,Promoter,RERA_Number,Location,District,State,PAN,Email\n"
            '"Sitemap FAQs Feedback","Skip to Main Content","P51800002451","Mumbai","Mumbai Suburban","Maharashtra","x","x@y"\n'
            '"MEDHA CHSL","MEDHA CHSL","P51800006437","Mumbai","Mumbai Suburban","Maharashtra","secret","private@y"\n'
        )
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "export.csv"
            path.write_text(content, encoding="utf-8")
            records, rejected, sensitive = rera_csv_import.load_registry_csv(path, "Mumbai")

        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["rera_id"], "P51800006437")
        self.assertEqual(len(rejected), 1)
        self.assertEqual(set(sensitive), {"PAN", "Email"})


    def test_daily_batch_bounded_and_rotates_without_portal_network(self):
        with tempfile.TemporaryDirectory() as tmp:
            export = Path(tmp) / "thane.csv"
            header = "Project_Name,Promoter,RERA_Number,District,State\n"
            rows = "".join(
                f"Registered Project {i},Builder {i},P518{i:08d},Thane,Maharashtra\n"
                for i in range(1, 5)
            )
            export.write_text(header + rows, encoding="utf-8")
            day = date(2026, 10, 13)
            district, first, _, _ = rera_csv_import.select_daily_records(
                tmp, "Thane", limit=2, run_date=day
            )
            _, second, _, _ = rera_csv_import.select_daily_records(
                tmp, "Thane", limit=2, run_date=day + timedelta(days=4)
            )
            self.assertEqual(district, "Thane")
            self.assertEqual(len(first), 2)
            self.assertEqual(len(second), 2)
            self.assertTrue({r["rera_id"] for r in first}.isdisjoint(
                {r["rera_id"] for r in second}
            ))

    def test_daily_limit_rejects_unbounded_batch(self):
        with self.assertRaises(ValueError):
            rera_csv_import.select_daily_records("/nonexistent", "Thane", limit=101)

    def test_missing_authorized_source_fails_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(ValueError):
                rera_csv_import.select_daily_records(tmp, "Thane", run_date=date(2026, 10, 13))


class SnapshotDryRunTests(unittest.TestCase):
    def test_id_formats_fail_closed(self):
        for prefix in ("PR", "PM", "PP", "PC"):
            self.assertTrue(rera_table.valid_maharera_id(prefix + "1234567890123"))
        self.assertTrue(rera_table.valid_maharera_id("P51700000001"))
        for value in ("", "P123", "PA1234567890123", "PR123456789012", "PR1234567890123\n"):
            self.assertFalse(rera_table.valid_maharera_id(value))

    def test_snapshot_preserves_original_district_and_missing_fields(self):
        with tempfile.TemporaryDirectory() as directory:
            csv_path = Path(directory) / "input.csv"
            csv_path.write_text(
                "rera_id,project_name,promoter_name,district,taluka,as_of\n"
                "PM1234567890123,Public Project,,Raigarh,Panvel,2026-12-17\n"
                "PR1330002500050,Tulip Apartment Phase-II,,Raigarh,Panvel,2026-12-17\n"
                "PR1330002500053,04 may,,Raigarh,Panvel,2026-12-17\n"
                "PR2000002500044,Tulip Apartment Phase-I,,Raigarh,Panvel,2026-12-17\n",
                encoding="utf-8",
            )
            rows, skipped, _ = rera_csv_import.load_registry_csv(csv_path, "Raigad")
            self.assertEqual(len(rows), 1)
            self.assertEqual(len(skipped), 3)
            self.assertTrue(all("Quarantined" in r["reason"] for r in skipped))
            record = rows[0]
            self.assertEqual(record["district"], "Raigarh")
            self.assertEqual(record["location"], "Panvel")
            self.assertEqual(record["taluka"], "Panvel")
            payload = rera_import.registry_payload(record)
            self.assertNotIn("developer", payload)
            self.assertNotIn("official_source_url", payload)
            self.assertNotIn("last_verified_at", payload)
            self.assertFalse(payload["verified"])
            with self.assertRaisesRegex(RuntimeError, "dry-run only"):
                rera_csv_import.commit_batches(rows, 50, "never-connect")
            with self.assertRaisesRegex(RuntimeError, "dry-run only"):
                rera_import.insert_registry_batch(None, rows)


    def test_preflight_checks_index_on_the_exact_read_only_target(self):
        ref="abcdefghijklmnopqrst"
        def probe(command, **kwargs):
            self.assertEqual(command[0],"psql")
            self.assertIn("indisunique",command[-1])
            self.assertIn("indpred IS NULL",command[-1])
            self.assertIn("default_transaction_read_only=on",kwargs["env"]["PGOPTIONS"])
            self.assertEqual(kwargs["env"]["PGSSLMODE"],"verify-full")
            self.assertNotIn("PGHOSTADDR",kwargs["env"])
            return SimpleNamespace(stdout="t\n")
        with patch.dict(os.environ, {"PGHOST":"db."+ref+".supabase.co","PGHOSTADDR":"unsafe"}, clear=True):
            result=rera_csv_import.preflight_registry_target("https://"+ref+".supabase.co",ref,run=probe)
            self.assertTrue(result["unique_rera_id"])
            self.assertEqual(result["project_ref"],ref)
            self.assertEqual(result["binding"],"NEXT_PUBLIC_SUPABASE_URL")
            with self.assertRaisesRegex(RuntimeError,"No usable"):
                rera_csv_import.preflight_registry_target("https://"+ref+".supabase.co",ref,run=lambda *a,**k:SimpleNamespace(stdout="f"))
            with self.assertRaisesRegex(RuntimeError,"does not match"):
                rera_csv_import.preflight_registry_target("https://other.supabase.co",ref,run=self.fail)

    def test_offline_pilot_and_conflict_do_nothing_preserve_existing_fields(self):
        existing="P51700000001"
        new="PM1234567890123"
        rows=[{"title":"Snapshot Project","rera_id":n,"snapshot_date":"2026-12-17","snapshot_status":"ongoing"} for n in (existing,new)]
        stored={existing:{"slug":"owner-edited","official_source_url":"keep-existing","last_verified_at":"keep-date"}}
        before=stored[existing].copy()
        pending, skipped=rera_csv_import.plan_snapshot_pilot(rows,[existing])
        self.assertEqual(([x["rera_id"] for x in pending],skipped),([new],1))
        class FakeClient:
            def table(inner, name):
                self.assertEqual(name,"properties")
                return inner
            def upsert(inner, payloads, **options):
                self.assertEqual(options,{"on_conflict":"rera_id","ignore_duplicates":True})
                inserted=[]
                for value in payloads:
                    if value["rera_id"] not in stored:
                        stored[value["rera_id"]]=value.copy()
                        inserted.append(value)
                return SimpleNamespace(execute=lambda:SimpleNamespace(data=inserted))
        self.assertEqual(rera_import.insert_registry_batch(FakeClient(),rows,approved_snapshot_pilot=True),1)
        self.assertEqual(rera_import.insert_registry_batch(FakeClient(),rows,approved_snapshot_pilot=True),0)
        self.assertEqual(stored[existing],before)
        self.assertFalse(stored[new]["verified"])
        self.assertNotIn("last_verified_at",stored[new])


if __name__ == "__main__":
    unittest.main()
