"""Offline fixtures only; no live provider request, no publication."""
import importlib.util,io,json,pathlib,tempfile,unittest
from unittest.mock import patch
from PIL import Image
spec=importlib.util.spec_from_file_location("collector",pathlib.Path(__file__).resolve().parents[1]/"scripts/collect-destination-photos.py")
collector=importlib.util.module_from_spec(spec);spec.loader.exec_module(collector)
def jpeg(color):
    result=io.BytesIO();Image.new("RGB",(1200,675),color).save(result,"JPEG");return result.getvalue()
def info(name):
    return {"source":"Wikimedia Commons","sourcePage":"https://commons.wikimedia.org/wiki/File:"+name+".jpg","author":"Fixture author","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","subject":name}
TARGET={"countryCode":"AU","slug":"brisbane-au","city":"Brisbane","country":"Australia","wikipediaTitle":"Brisbane"}
class ReviewQueue(unittest.TestCase):
    def test_exact_identity_and_distinct_candidates(self):
        with tempfile.TemporaryDirectory() as folder,patch.dict(collector.os.environ,{},clear=True),patch.object(collector.time,"sleep"),patch.object(collector,"commons_titles",return_value=["File:repeat.jpg","File:second.jpg"]),patch.object(collector.media,"commons_candidate",side_effect=[(info("one"),jpeg("red")),(info("repeat"),jpeg("red")),(info("two"),jpeg("blue"))]):
            result=collector.collect([TARGET],pathlib.Path(folder),2,60)
            self.assertFalse(result["publicationAutomatic"])
            self.assertEqual(len(result["assets"]),2)
            for photo in result["assets"]:
                self.assertEqual(photo["countryCode"],"AU")
                self.assertEqual(photo["slug"],"brisbane-au")
                self.assertEqual(photo["city"],"Brisbane")
                self.assertEqual(photo["reviewStatus"],"candidate")
                self.assertTrue(photo["file"].startswith("au/brisbane-au/"))
                self.assertTrue((pathlib.Path(folder)/photo["file"]).is_file())
            self.assertEqual(json.loads((pathlib.Path(folder)/"candidate-manifest.json").read_text()),result)
    def test_invalid_target_or_public_output_rejected(self):
        for change in ({"slug":"../../public"},{"countryCode":"ZZZ"},{"city":""}):
            with self.assertRaises(ValueError):collector.validate_target({**TARGET,**change})
        with self.assertRaises(ValueError):collector.collect([TARGET],collector.HERE.parent/"public/images/destinations",1,60)
    def test_reviewed_exclusions_are_not_reintroduced_by_alias_search(self):
        from urllib.parse import urlsplit,parse_qs
        target={**TARGET,"city":"‘Brisbane","rejectedCommonsFiles":["File:Rejected original.jpg"]}
        replies={"query":{"pages":[{"title":"File:Rejected_original.jpg"},{"title":"File:New_city_photo.jpg"}]}}
        with patch.object(collector.media,"api",return_value=replies) as api,patch.object(collector.time,"sleep"):
            self.assertEqual(collector.commons_titles(target,2),["File:New_city_photo.jpg"])
            terms=[parse_qs(urlsplit(call.args[0]).query)["gsrsearch"][0] for call in api.call_args_list]
            self.assertTrue(any('intitle:"Brisbane"' in s for s in terms))
            self.assertLessEqual(len(terms),3)
        with tempfile.TemporaryDirectory() as folder,patch.dict(collector.os.environ,{},clear=True),patch.object(collector.time,"sleep"),patch.object(collector,"commons_titles",return_value=["File:New_city_photo.jpg"]),patch.object(collector.media,"commons_candidate",side_effect=[(info("Rejected_original"),jpeg("red")),(info("New_city_photo"),jpeg("blue"))]):
            report=collector.collect([target],pathlib.Path(folder),1,60)
            self.assertEqual(len(report["assets"]),1)
            self.assertIn("New_city_photo",report["assets"][0]["sourcePage"])
            self.assertEqual(report["assets"][0]["reviewStatus"],"candidate")
if __name__=="__main__":unittest.main()
