"""Bounded offline fixtures; no supplier requests, credentials or publication."""
import importlib.util
import io
import json
import pathlib
import tempfile
import unittest
from unittest.mock import patch
from PIL import Image

spec=importlib.util.spec_from_file_location("enrich",pathlib.Path(__file__).resolve().parents[1]/"scripts/enrich-static-media.py")
media=importlib.util.module_from_spec(spec)
spec.loader.exec_module(media)

def jpeg(color):
    b=io.BytesIO()
    Image.new("RGB",(1200,675),color).save(b,"JPEG",exif=b"Exif\x00\x00")
    return b.getvalue()

def commons_meta(license="CC BY-SA 4.0",author="Fixture author",url="https://creativecommons.org/licenses/by-sa/4.0/",restrictions=""):
    return {"query":{"pages":[{"imageinfo":[{"mime":"image/jpeg","width":1200,"height":675,"descriptionurl":"https://commons.wikimedia.org/wiki/File:Fixture.jpg","url":"https://upload.wikimedia.org/wikipedia/commons/a/ab/Fixture.jpg","extmetadata":{k:{"value":v} for k,v in {"LicenseShortName":license,"Artist":author,"LicenseUrl":url,"Restrictions":restrictions}.items()}}]}]}}

class OfflineEnrichment(unittest.TestCase):
    def setUp(self):
        self.network=patch.object(media.OPENER,"open",side_effect=AssertionError("Unexpected network call"))
        self.network.start()
        self.addCleanup(self.network.stop)
    def test_summary_first_and_attribution(self):
        summary={"originalimage":{"source":"https://upload.wikimedia.org/wikipedia/commons/a/ab/Fixture.jpg"}}
        with patch.object(media,"api",side_effect=[summary,commons_meta()]) as api,patch.object(media,"fetch",return_value=jpeg("red")):
            info,data=media.commons_candidate("Fixture")
            self.assertIn("/api/rest_v1/page/summary/",api.call_args_list[0].args[0])
            self.assertEqual(info["author"],"Fixture author")
            self.assertEqual(info["license"],"CC BY-SA 4.0")
            with Image.open(io.BytesIO(media.convert(data))) as photo:
                self.assertEqual(photo.format,"WEBP")
                self.assertEqual(photo.size,(960,540))
                self.assertFalse(photo.getexif())
    def test_reject_unlicensed_or_unattributed(self):
        for meta in [commons_meta(license="CC BY-NC 4.0"),commons_meta(author="unknown"),commons_meta(url="https://example.org/"),commons_meta(restrictions="Editorial only")]:
            with self.subTest(meta=meta),patch.object(media,"commons_file",return_value="File:Fixture.jpg"),patch.object(media,"api",return_value=meta),patch.object(media,"fetch") as fetch:
                with self.assertRaises(ValueError):
                    media.commons_candidate("Fixture")
                fetch.assert_not_called()
    def test_pexels_fallback_only_and_candidate_dedup(self):
        def info(name):
            return {"sourcePage":"https://commons.wikimedia.org/wiki/File:"+name+".jpg","source":"Wikimedia Commons","author":"Fixture author","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","subject":name}
        with tempfile.TemporaryDirectory() as directory,patch.dict(media.os.environ,{"PEXELS_API_KEY":"fixture-only"},clear=True),patch.object(media.time,"sleep"),patch.object(media,"commons_candidate",side_effect=[(info("one"),jpeg("red")),(info("duplicate"),jpeg("red"))]),patch.object(media,"pexels_candidate",return_value=({**info("two"),"source":"Pexels","sourceId":2,"license":"Pexels License","licenseUrl":"https://www.pexels.com/license/"},jpeg("blue"))) as pexels:
            out=pathlib.Path(directory)
            media.enrich({"fixture":["one","two"]},out)
            assets=json.loads((out/"attribution.json").read_text())["assets"]
            self.assertEqual(len(assets),2)
            self.assertEqual(len({a["sha256"] for a in assets}),2)
            self.assertTrue(all(a["reviewStatus"]=="candidate" for a in assets))
            pexels.assert_called_once()
    def test_pexels_orientation_and_attribution(self):
        data={"photos":[{"id":7,"photographer":"Fixture photographer","width":1200,"height":675,"url":"https://www.pexels.com/photo/7/","src":{"large2x":"https://images.pexels.com/photos/7/fixture.jpg"}}]}
        with patch.dict(media.os.environ,{"PEXELS_API_KEY":"fixture-only"},clear=True),patch.object(media,"api",return_value=data) as api,patch.object(media,"fetch",return_value=jpeg("green")):
            info,_=media.pexels_candidate("Fixture",set())
            self.assertIn("orientation=landscape",api.call_args.args[0])
            self.assertEqual(info["author"],"Fixture photographer")
            self.assertEqual(info["licenseUrl"],"https://www.pexels.com/license/")
