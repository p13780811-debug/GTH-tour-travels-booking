"""Build one airport's small photo directory from a locally supplied Nuitée country CSV.

Source list: https://github.com/liteapi-travel/nodejs-sdk/blob/aea68c95f96e4fbde5af0a73840f3d59abbe31ce/STATICDATA.md
Verify the current branded property page and the supplier's original image before inclusion.
No API credentials, search, rates, booking requests or bulk downloads.
"""
import argparse
import csv
import heapq
import json
import math
import os
import re
import tempfile
import unicodedata
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[2]
PROPERTY_HOST = "hotel.gthproglobal.com"
PHOTO_HOSTS = {"q-xx.bstatic.com", "cf.bstatic.com", "i.travelapi.com", "static.cupid.travel",
               "liteapi-travel-static-data.s3.amazonaws.com"}
MAX_CHECKS = 32
RESERVE = 10


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class PropertyMeta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.fields = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and attrs.get("property") in {"og:title", "og:image"}:
            self.fields[attrs["property"]] = attrs.get("content", "")


def clean(value):
    return " ".join(unicodedata.normalize("NFKC", value or "").split())


def distance(lat, lon, other_lat, other_lon):
    rad = math.radians
    h = math.sin(rad(other_lat-lat)/2)**2 + math.cos(rad(lat))*math.cos(rad(other_lat))*math.sin(rad(other_lon-lon)/2)**2
    return 12742 * math.asin(math.sqrt(min(1, h)))


def candidates(source, airport):
    _, _, city, country, lat, lon = airport
    with source.open(encoding="utf-8-sig", newline="") as stream:
        rows = csv.DictReader(stream)
        fields = {"HotelID", "City", "Country", "Name", "Address", "Latitude", "Longitude", "Image"}
        if not fields.issubset(rows.fieldnames or []):
            raise ValueError("Expected the supplier country CSV schema")
        for row in rows:
            hotel_id, name, hotel_city, photo = (clean(row[k]) for k in ("HotelID", "Name", "City", "Image"))
            if (row["Country"].upper() != country or not re.fullmatch(r"lp[0-9a-f]{5,32}", hotel_id)
                    or not 3 <= len(name) <= 160 or not 1 <= len(hotel_city) <= 100):
                continue
            try:
                url = urlsplit(photo)
                y, x = float(row["Latitude"]), float(row["Longitude"])
                if not (-90 <= y <= 90 and -180 <= x <= 180) or (x == y == 0):
                    continue
                if (url.scheme != "https" or url.netloc not in PHOTO_HOSTS or url.fragment or len(photo) > 1600
                        or re.search(r"placeholder|no[-_]?image|default[-_]?hotel", photo, re.I)):
                    continue
            except ValueError:
                continue
            km = distance(lat, lon, y, x)
            if km <= 10 or city.casefold() == hotel_city.casefold():
                yield km, hotel_id, dict(id=hotel_id, name=name, city=hotel_city, country=country,
                                         latitude=y, longitude=x, image=photo, address=clean(row["Address"])[:240])


def verify(profile, http):
    # Untracked public page with no stay dates. The property's own social image identifies the hotel ID.
    property_url = urlunsplit(("https", PROPERTY_HOST, "/hotels/" + profile["id"], "", ""))
    with http.open(property_url, timeout=8) as page:
        meta = PropertyMeta()
        meta.feed(page.read(150_000).decode("utf-8", errors="replace"))
    image = urlsplit(meta.fields.get("og:image", ""))
    title = clean(meta.fields.get("og:title", "").partition(" - GTH PRO")[0])
    if (image.scheme != "https" or image.netloc != PROPERTY_HOST
            or image.path != "/v1/hotels/preview-image/" + profile["id"]
            or not 3 <= len(title) <= 160):
        return False
    # Skip rebranded/unrelated pages unless the present name still matches the source photo's property.
    words = lambda s: "".join(c for c in unicodedata.normalize("NFKD", s.casefold()) if c.isalnum())
    if words(title) != words(profile["name"]):
        return False
    with http.open(Request(profile["image"], headers={"Range": "bytes=0-511"}), timeout=8) as photo:
        data = photo.read(512)
        if not photo.headers.get_content_type().startswith("image/"):
            return False
        if not (data.startswith((b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n")) or data[8:12] in (b"WEBP", b"avif")):
            return False
    profile["name"] = title
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("iata", help="One commercial arrival airport")
    parser.add_argument("country_csv", type=Path, help="Local file from the official country export")
    args = parser.parse_args()
    airports = json.loads((ROOT / "src/data/worldwide-airports.json").read_text())
    airport = next((row for row in airports if row[0] == args.iata), None)
    if not airport or args.country_csv.stat().st_size > 64_000_000:
        parser.error("Supply a known airport and a single country CSV up to 64 MB")
    nearest = heapq.nsmallest(MAX_CHECKS, candidates(args.country_csv, airport), key=lambda entry: entry[:2])
    http = build_opener(NoRedirect())
    hotels, ids, photos, addresses = [], set(), set(), set()
    for _, hotel_id, profile in nearest:
        photo = profile["image"].partition("?")[0]
        address = (profile["city"].casefold(), profile["address"].casefold())
        if hotel_id in ids or photo in photos or (address[1] and address in addresses):
            continue
        try:
            if not verify(profile, http):
                continue
        except (URLError, TimeoutError, OSError, ValueError):
            continue
        hotels.append(profile)
        ids.add(hotel_id)
        photos.add(photo)
        addresses.add(address)
        if len(hotels) == RESERVE:
            break
    if not hotels:
        parser.exit(1, "No verified property and photo pairs. Existing catalogue preserved.\n")
    target = ROOT / "public/data/airport-hotels"
    target.mkdir(parents=True, exist_ok=True)
    result = {"iata": airport[0], "scope": {"country": airport[3], "city": airport[2], "page": 1},
              "verifiedOn": datetime.now(timezone.utc).date().isoformat(), "available": True, "nearby": [], "items": hotels}
    with tempfile.NamedTemporaryFile("w", dir=target, delete=False, encoding="utf-8") as out:
        json.dump(result, out, indent=2, ensure_ascii=False, allow_nan=False)
        out.write("\n")
    os.chmod(out.name, 0o644)
    os.replace(out.name, target / (airport[0] + ".json"))
    covered = sorted(p.stem for p in target.glob("*.json") if re.fullmatch("[A-Z]{3}", p.stem))
    index = ROOT / "src/data/airport-hotel-catalogues.json"
    with tempfile.NamedTemporaryFile("w", dir=index.parent, delete=False) as manifest:
        manifest.write(json.dumps(covered) + "\n")
    os.chmod(manifest.name, 0o644)
    os.replace(manifest.name, index)
    print(f"{airport[0]}: verified {len(hotels)} supplier properties and original photographs", flush=True)


if __name__ == "__main__":
    main()
