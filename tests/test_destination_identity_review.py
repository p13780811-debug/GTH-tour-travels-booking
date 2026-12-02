import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location("review",Path(__file__).resolve().parents[1]/"scripts"/"review_destination_identity.py")
review=importlib.util.module_from_spec(spec);spec.loader.exec_module(review)
class IdentityReviewTests(unittest.TestCase):
 def setUp(self):
  self.row={"table":"hotel_catalog","source":"osm","source_id":"node/123","country_code":None,"city":None,"latitude":19.1,"longitude":72.8,"extract_country_hint":"IN"}
  self.evidence={"kind":"osm_exact","source_url":"https://www.openstreetmap.org/node/123","source_version":"reviewed-fixture","snapshot_sha256":review.digest(self.row),"latitude":19.1,"longitude":72.8,"country_code":"IN","country":"India","city":"Mumbai","explicit_city_evidence":True}
 def test_no_evidence_no_guess(self):
  self.assertEqual(review.proposal(self.row,None,{"IN":"India"})["status"],"unresolved")
 def test_exact_evidence_proposes_only_missing_fields(self):
  self.assertEqual(review.proposal(self.row,self.evidence,{"IN":"India"})["proposed"],{"country_code":"IN","city":"Mumbai"})
 def test_conflict_and_stale_snapshot(self):
  for evidence in [dict(self.evidence,source_url="https://www.openstreetmap.org/node/124"),dict(self.evidence,latitude=19.2),dict(self.evidence,snapshot_sha256="wrong"),dict(self.evidence,country="Other")]:
   self.assertEqual(review.proposal(self.row,evidence,{"IN":"India"})["status"],"unresolved")
 def test_country_boundary_does_not_guess_city(self):
  e=dict(self.evidence,kind="offline_boundary",source_url="https://www.geoboundaries.org/",unique_interior_match=True,boundary_sha256="a"*64)
  self.assertEqual(review.proposal(self.row,e,{"IN":"India"})["proposed"],{"country_code":"IN"})
  self.assertEqual(review.proposal(self.row,dict(e,unique_interior_match=False),{"IN":"India"})["status"],"unresolved")
if __name__=="__main__":unittest.main()
