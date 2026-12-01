#!/usr/bin/env python3
"""Offline-only licensed transport/destination enrichment. Never writes a database.
Candidate assets require visual/editorial review before they enter the runtime registry.
Requires Pillow. PEXELS_API_KEY may be supplied via the local environment only."""
import argparse, hashlib, html, io, json, os, pathlib, re, time
import urllib.parse, urllib.request, urllib.error
from html.parser import HTMLParser
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parents[1]
USER_AGENT = "GTHPRO-MediaEnrichment/1.0 (https://www.gthproglobal.com; official@gthproglobal.com)"
LIMIT = 20 * 1024 * 1024
Image.MAX_IMAGE_PIXELS = 30_000_000
TRANSPORT = {
    "flights": ["Airbus A350", "Boeing 787 Dreamliner", "Airbus A380", "Boeing 777", "Boeing 747", "Airbus A320 family", "Boeing 737 Next Generation", "Airbus A330", "Embraer E-Jet family", "Airbus A220", "Boeing 767", "Airbus A340"],
    "train": ["Shinkansen", "ICE 3", "TGV", "British Rail Class 800", "KTX-Sancheon", "Eurostar e320", "British Rail Class 390", "British Rail Class 43 (HST)", "TGV Duplex", "ICE 4", "N700 Series Shinkansen"],
    "bus": ["Coach (bus)", "Mercedes-Benz Tourismo", "Volvo 9700", "Setra S 515 HD", "Scania Citywide", "Volvo 9900", "Mercedes-Benz Citaro", "Alexander Dennis Enviro400", "New Routemaster", "MAN Lion\u0027s Coach", "Neoplan Tourliner", "Van Hool TX"],
    "ferry": ["MS Stena Hollandica", "MS Spirit of Tasmania II", "Ferry", "HSC Fjord Cat", "MS Pride of Rotterdam", "MS Color Magic", "MS Color Fantasy", "MV Spirit of Britain", "MS Viking Grace", "MS Silja Serenade", "MV Loch Seaforth", "MS Finnstar"],
    "cruises": ["MS Queen Mary 2", "Celebrity Edge", "Symphony of the Seas", "Norwegian Bliss", "MSC Seaside", "Queen Elizabeth (ship)", "MS Queen Victoria", "Oasis of the Seas", "Allure of the Seas", "Celebrity Eclipse", "Costa Smeralda (ship)", "Norwegian Epic"],
    "cars": ["Toyota Corolla (E210)", "Honda Civic (eleventh generation)", "Volkswagen Golf Mk8", "Toyota Yaris (XP210)", "Mazda3", "Hyundai i30", "Škoda Octavia", "Ford Focus (fourth generation)", "Kia Ceed", "Toyota Camry (XV70)", "Honda Accord (tenth generation)", "BMW 3 Series (G20)"],
    "transfers": ["Toyota Alphard", "Mercedes-Benz V-Class", "Mercedes-Benz Vito", "Toyota Innova", "Volkswagen Multivan", "Mercedes-Benz Sprinter", "Ford Tourneo Custom", "Toyota HiAce", "Hyundai Staria", "Volkswagen Transporter (T6)", "Citroën SpaceTourer", "Peugeot Traveller"]
}
LICENSES = {**{f"CC BY {v}": f"https://creativecommons.org/licenses/by/{v}/" for v in ("2.0","2.5","3.0","4.0")},
            **{f"CC BY-SA {v}": f"https://creativecommons.org/licenses/by-sa/{v}/" for v in ("2.0","2.5","3.0","4.0")},
            "CC0 1.0":"https://creativecommons.org/publicdomain/zero/1.0/",
            "Public domain":"https://creativecommons.org/publicdomain/mark/1.0/"}
class Text(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True); self.parts=[]
    def handle_data(self, data): self.parts.append(data)
def plain(value):
    parser=Text();parser.feed(str(value));return " ".join(" ".join(parser.parts).split())
def safe_url(url, hosts):
    u=urllib.parse.urlsplit(url)
    if u.hostname not in hosts or u.username or u.password or u.port or u.scheme not in ("http","https",""):
        print("SOURCE_REJECT", "scheme="+str(u.scheme), "host="+str(u.hostname), "credentials="+str(bool(u.username or u.password)), "port="+str(bool(u.port)),flush=True)
        raise ValueError("unexpected source")
    # MediaWiki metadata sometimes gives http or protocol-relative source
    # links. Upgrade only exact known hosts; every actual request stays HTTPS.
    return urllib.parse.urlunsplit(("https",u.hostname,u.path,u.query,""))
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs): return None
OPENER=urllib.request.build_opener(NoRedirect())
def fetch(url, hosts, limit=LIMIT, headers=None):
    url=safe_url(url,hosts)
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":USER_AGENT,**(headers or {})})
            with OPENER.open(req,timeout=20) as response:
                if response.headers.get("Content-Length","").isdigit() and int(response.headers["Content-Length"])>limit:
                    raise ValueError("source too large")
                data=response.read(limit+1)
                if len(data)>limit: raise ValueError("source too large")
                return data
        except urllib.error.HTTPError as error:
            if error.code not in (429,500,502,503,504) or attempt==2:raise
            time.sleep(3*(attempt+1))
def api(url,host,headers=None):
    return json.loads(fetch(url,{host},2*1024*1024,headers))
def commons_file(title):
    # Summary first; MediaWiki pageimages only identifies the same lead file
    # when the REST summary is missing or unavailable.
    encoded=urllib.parse.quote(title.replace(" ","_"),safe="")
    summary_url="https://en.wikipedia.org/api/rest_v1/page/summary/"+encoded
    try:
        summary=api(summary_url,"en.wikipedia.org")
        image=summary.get("originalimage",{}).get("source","")
        u=urllib.parse.urlsplit(image)
        if u.hostname=="upload.wikimedia.org" and u.path.startswith("/wikipedia/commons/") and "/thumb/" not in u.path:
            return "File:"+urllib.parse.unquote(u.path.split("/")[-1])
    except (ValueError,KeyError,OSError): pass
    query=urllib.parse.urlencode({"action":"query","format":"json","formatversion":2,"redirects":1,
        "prop":"pageimages","piprop":"name","pilicense":"free","titles":title})
    pages=api("https://en.wikipedia.org/w/api.php?"+query,"en.wikipedia.org")["query"]["pages"]
    return "File:"+pages[0]["pageimage"]
def commons_candidate(title):
    file=commons_file(title)
    query=urllib.parse.urlencode({"action":"query","format":"json","formatversion":2,"redirects":1,
        "titles":file,"prop":"imageinfo","iiprop":"url|size|mime|extmetadata","iiurlwidth":1600})
    pages=api("https://commons.wikimedia.org/w/api.php?"+query,"commons.wikimedia.org")["query"]["pages"]
    item=pages[0]["imageinfo"][0]; meta=item["extmetadata"]
    value=lambda k:plain(meta.get(k,{}).get("value",""))
    license_name=value("LicenseShortName");author=value("Artist")
    if item["mime"]!="image/jpeg" or item["width"]<1000 or item["height"]<563 or item["width"]/item["height"]<1.25:
        raise ValueError("not suitable landscape JPEG")
    if not author or len(author)>500 or author.lower() in ("unknown","anonymous","unidentified","n/a"):
        raise ValueError("missing attributable author")
    license_name=license_name.replace(" International","")
    if license_name not in LICENSES: raise ValueError("unapproved license")
    declared=value("LicenseUrl").replace("http://","https://",1).rstrip("/")
    if declared.endswith("/deed.en"):declared=declared[:-8].rstrip("/")
    expected=LICENSES[license_name]
    if declared!=expected.rstrip("/"):
        if not (license_name=="Public domain" and not declared and value("Copyrighted").lower()=="false" and value("License").lower() in ("pd","public domain")):
            raise ValueError("license URL mismatch")
    if value("Restrictions") not in ("","None","none"):raise ValueError("additional restrictions")
    source=safe_url(item["descriptionurl"],{"commons.wikimedia.org"})
    if "/wiki/File:" not in urllib.parse.urlsplit(source).path:raise ValueError("invalid file page")
    url=safe_url(item.get("thumburl") or item["url"],{"upload.wikimedia.org","thumb.wikimedia.org"})
    if not urllib.parse.urlsplit(url).path.startswith("/wikipedia/commons/"):
        raise ValueError("invalid file page")
    return {"source":"Wikimedia Commons","sourcePage":source,"author":author,
        "license":license_name,"licenseUrl":expected,"sourceImage":url,"subject":title},fetch(url,{"upload.wikimedia.org","thumb.wikimedia.org"})
def pexels_candidate(query,used):
    key=os.environ.get("PEXELS_API_KEY","").strip()
    if not key:raise ValueError("Pexels key not configured for offline run")
    q=urllib.parse.urlencode({"query":query+" photograph","orientation":"landscape","per_page":15})
    photos=api("https://api.pexels.com/v1/search?"+q,"api.pexels.com",{"Authorization":key})["photos"]
    for p in photos:
        if p["id"] in used or not p.get("photographer") or p["width"]<1000 or p["height"]<563:continue
        source=safe_url(p["url"],{"www.pexels.com"})
        url=safe_url(p["src"]["large2x"],{"images.pexels.com"})
        return {"source":"Pexels","sourcePage":source,"author":p["photographer"],"license":"Pexels License",
            "licenseUrl":"https://www.pexels.com/license/","sourceImage":url,"subject":query,"sourceId":p["id"]},fetch(url,{"images.pexels.com"})
    raise ValueError("no suitable Pexels candidate")
def convert(data):
    with Image.open(io.BytesIO(data)) as raw:
        if raw.format not in ("JPEG","PNG","WEBP") or getattr(raw,"n_frames",1)!=1:raise ValueError("unsupported image")
        raw.load();img=ImageOps.exif_transpose(raw).convert("RGB")
        if img.width<1000 or img.height<563 or img.width/img.height<1.25:raise ValueError("unsuitable actual dimensions")
        img=ImageOps.fit(img,(960,540),method=Image.Resampling.LANCZOS)
        out=io.BytesIO();img.save(out,"WEBP",quality=80,method=6)
        result=out.getvalue()
        if len(result)>350_000:raise ValueError("asset byte budget")
        return result
def enrich(groups,out):
    out.mkdir(parents=True,exist_ok=True); assets=[];used_pages=set();used_hashes=set();used_ids=set()
    for mode,titles in groups.items():
        count=0
        for provider in ("commons","pexels"):
            if provider=="pexels" and not os.environ.get("PEXELS_API_KEY"):continue
            for title in titles:
                if count>=2:break
                try:
                    info,raw=commons_candidate(title) if provider=="commons" else pexels_candidate(title,used_ids)
                    converted=convert(raw); digest=hashlib.sha256(converted).hexdigest()
                    if info["sourcePage"] in used_pages or digest in used_hashes:continue
                    filename=f"{mode}-{count+1:02d}.webp"; (out/filename).write_bytes(converted)
                    assets.append({**info,"file":filename,"category":mode,"width":960,"height":540,
                        "sha256":digest,"bytes":len(converted),"modifications":"Cropped to 16:9, resized and encoded as WebP; metadata removed.",
                        "reviewStatus":"candidate"})
                    used_pages.add(info["sourcePage"]);used_hashes.add(digest)
                    if "sourceId" in info:used_ids.add(info["sourceId"])
                    count+=1;print("CANDIDATE",filename,info["source"],info["license"],flush=True)
                except (OSError,ValueError,KeyError,IndexError,TypeError) as e:
                    print("SKIPPED",mode,title,type(e).__name__,str(e) if isinstance(e,ValueError) and str(e) in ("unexpected source","source too large","not suitable landscape JPEG","missing attributable author","unapproved license","license URL mismatch","additional restrictions","invalid file page","unsupported image","unsuitable actual dimensions","asset byte budget") else "",flush=True)
                time.sleep(0.7)
        if count!=2:print("INCOMPLETE",mode,count,flush=True)
    (out/"attribution.json").write_text(json.dumps({"version":1,"assets":assets},ensure_ascii=False,indent=2)+"\n")
    if len(assets)!=2*len(groups):raise SystemExit("Incomplete licensed candidate inventory; no publication.")
def main():
    p=argparse.ArgumentParser();p.add_argument("--output",type=pathlib.Path,required=True)
    p.add_argument("--destination",action="append",default=[],help="slug=Wikipedia title; offline candidate mode")
    args=p.parse_args();groups=TRANSPORT
    if args.destination:
        groups={}
        for value in args.destination:
            slug,sep,title=value.partition("=")
            if not sep or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",slug) or not title.strip():p.error("invalid destination")
            groups[slug]=[title,title+" tourism",title+" landmarks"]
    enrich(groups,args.output)
if __name__=="__main__":main()
