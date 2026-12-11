"""Local places must be sourced, classified and privacy-safe before mapping."""
import datetime as dt
import json
import re
import unittest
from pathlib import Path
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/"data"/"local-places.json"
CATS={"dementia_care","memory_cafe","caregiver","library","book_club","social","memory_clinic"}

class LocalPlacesTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d=json.loads(DATA.read_text(encoding="utf-8"))
        cls.places=cls.d["locations"]
    def test_version_and_pilot_coverage(self):
        self.assertEqual(self.d["version"],1)
        self.assertIn("Santa Barbara",self.d["coverage"])
        self.assertIn("Chicago",self.d["coverage"])
        self.assertIn("approximate",self.d["coordinate_notice"].lower())
        self.assertGreaterEqual(len(self.places),5)
    def test_each_place_has_checked_publisher_and_public_address(self):
        required={"id","name","category","dementia_specific","description","address","city","zip",
                  "lat","lon","coordinate_quality","website","source_url","source_checked_on","visit_note"}
        for p in self.places:
            with self.subTest(id=p.get("id")):
                self.assertTrue(required.issubset(p))
                self.assertRegex(p["id"],r"^[a-z0-9-]+$")
                self.assertIn(p["category"],CATS)
                self.assertIn(p["coordinate_quality"],("approximate",))
                self.assertIs(type(p["dementia_specific"]),bool)
                self.assertGreater(len(p["name"]),6)
                self.assertGreater(len(p["description"]),40)
                self.assertTrue(("CA" in p["address"]) or ("IL" in p["address"]))
                self.assertIn("USA",p["address"])
                self.assertRegex(p["zip"],r"^\d{5}$")
                self.assertTrue((34.3<p["lat"]<34.6 and -120.0<p["lon"]<-119.4) or
                                (41.7<p["lat"]<42.1 and -87.9<p["lon"]<-87.4))
                for k in ("source_url","website"):
                    u=urlsplit(p[k]);self.assertEqual(u.scheme,"https");self.assertTrue(u.hostname)
                day=dt.date.fromisoformat(p["source_checked_on"])
                self.assertLessEqual(day,dt.date.today())
                self.assertGreaterEqual(day,dt.date(2026,11,1))
    def test_no_duplicate_id_and_both_categories_present(self):
        self.assertEqual(len({p["id"] for p in self.places}),len(self.places))
        self.assertTrue(any(p["dementia_specific"] for p in self.places))
        self.assertTrue(any(not p["dementia_specific"] for p in self.places))
        self.assertTrue(any(p["category"]=="memory_cafe" for p in self.places))
        self.assertTrue(any(p["category"]=="book_club" for p in self.places))
    def test_general_social_and_library_not_claimed_as_dementia_specific(self):
        for p in self.places:
            if p["category"] in ("book_club","library","social"):
                self.assertFalse(p["dementia_specific"],p["id"])
                self.assertIn("general",p["description"].lower())
    def test_chicago_zip_60602_has_provider_sourced_dementia_resources(self):
        chicago=[x for x in self.places if x["city"]=="Chicago"]
        self.assertGreaterEqual(len(chicago),4)
        self.assertGreaterEqual(sum(x["dementia_specific"] for x in chicago),3)
        self.assertTrue(any(x["zip"]=="60602" for x in chicago))
        for item in chicago:
            self.assertIn("Chicago",item["address"])
            self.assertEqual(item["coordinate_quality"],"approximate")
            self.assertIn("https://",item["source_url"])
        self.assertEqual(sum(x["category"]=="memory_clinic" for x in chicago),2)
    def test_goleta_library_is_current_temporary_location(self):
        p=next(p for p in self.places if p["id"]=="gvl-express")
        self.assertIn("6500 Hollister",p["address"])
        self.assertNotIn("500 N Fairview",p["address"])
    def test_built_map_is_opt_in_and_no_tracker(self):
        s=(ROOT/"nearby.js").read_text(encoding="utf-8")
        self.assertIn("getCurrentPosition(",s)
        self.assertIn("nearby-toggle-map",s)
        self.assertIn("https://www.google.com/maps/embed/v1/search",s)
        self.assertIn("https://www.google.com/maps/search/",s)
        self.assertIn("NAVIBOA_MAPS_EMBED_KEY",s)
        self.assertNotIn("unpkg.com/leaflet@",s)
        self.assertNotIn("localStorage",s)
        self.assertNotIn("nominatim.openstreetmap.org",s)
        self.assertNotIn("watchPosition(",s)
    def test_never_ship_admin_assets_in_public_pages(self):
        y=(ROOT/".github/workflows/pages.yml").read_text(encoding="utf-8")
        self.assertIn("cp index.html es.html style.css app.js nearby.css nearby.js maps-config.js",y)
        self.assertIn("test -s public/maps-config.js",y)
        self.assertNotIn("nearby-global.js nearby.js",y)
        self.assertIn("public/data/review-queue.json",y)
        self.assertIn("public/data/reviews.json",y)
if __name__=="__main__":unittest.main()
