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
if __name__=="__main__":unittest.main()
