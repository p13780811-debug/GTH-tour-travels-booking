#!/usr/bin/env python3
"""Offline review queue ONLY. Never writes public files, storage, or a database.
Exact destination identities come from the checked-in observed public directory.
Search results are suggestions: editor must confirm actual subject, exact city,
original rights and attribution before copying any asset into the approved pool.
"""
import argparse, hashlib, importlib.util, json, os, pathlib, re, time
from urllib.parse import urlencode, unquote, urlsplit
import unicodedata

HERE=pathlib.Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("gth_enrich",HERE/"enrich-static-media.py")
media=importlib.util.module_from_spec(spec);spec.loader.exec_module(media)

def validate_target(row):
    if not isinstance(row,dict): raise ValueError("invalid target")
    if not re.fullmatch(r"[A-Z]{2}",row.get("countryCode","")) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",row.get("slug","")) or len(row["slug"])>140:
        raise ValueError("invalid destination identity")
    for field in ("city","country","wikipediaTitle"):
        value=row.get(field)
        if not isinstance(value,str) or not value.strip() or len(value)>140 or any(ord(c)<32 for c in value):
            raise ValueError("invalid destination label")
    hints=row.get("commonsCandidates",[])
    if not isinstance(hints,list) or len(hints)>12 or any(not isinstance(v,str) or not v.startswith("File:") or len(v)>250 or any(ord(c)<32 for c in v) for v in hints):
        raise ValueError("invalid Commons review hint")
    rejected=row.get("rejectedCommonsFiles",[])
    if not isinstance(rejected,list) or len(rejected)>30 or any(not isinstance(v,str) or not v.startswith("File:") or len(v)>250 or any(ord(c)<32 for c in v) for v in rejected):
        raise ValueError("invalid reviewed exclusion")
    return row

def file_key(value):
    return unicodedata.normalize("NFKC",unquote(value).replace("_"," ")).strip().casefold()

def commons_source_key(source):
    try:
        u=urlsplit(source)
        if u.scheme=="https" and u.hostname=="commons.wikimedia.org" and u.path.startswith("/wiki/File:"):
            return file_key(u.path[len("/wiki/"):])
    except (ValueError,TypeError): pass
    return ""

def commons_titles(target,limit,deadline=None):
    # Existing catalogue title and Wikipedia title are search leads only.
    # Never change the destination identity or automatically approve the result.
    city=target["city"].strip("‘’'").replace('"','')
    alias=target["wikipediaTitle"].replace('"','')
    country=target["country"].replace('"','')
    queries=list(dict.fromkeys([f'"{city}" "{country}" filetype:bitmap',
        f'"{alias}" "{country}" filetype:bitmap',f'intitle:"{alias}" filetype:bitmap']))
    cap=min(30,max(6,limit*3))
    excluded={file_key(v) for v in target.get("rejectedCommonsFiles",[])}
    seen=set();titles=[]
    for term in queries:
        if deadline is not None and time.monotonic()>=deadline:break
        query=urlencode({"action":"query","format":"json","formatversion":2,"generator":"search",
            "gsrnamespace":6,"gsrlimit":cap,"gsrsearch":term})
        try:doc=media.api("https://commons.wikimedia.org/w/api.php?"+query,"commons.wikimedia.org")
        except (OSError,ValueError,KeyError,IndexError,TypeError):continue
        for p in doc.get("query",{}).get("pages",[]):
            title=p.get("title")
            if not isinstance(title,str) or not title.startswith("File:"):continue
            key=file_key(title)
            if key in excluded or key in seen:continue
            seen.add(key);titles.append(title)
            if len(titles)>=cap:return titles
        time.sleep(.7)
    return titles

def pixabay_candidate(query,used):
    key=os.environ.get("PIXABAY_API_KEY","").strip()
    if not key: raise ValueError("Pixabay key not configured")
    params=urlencode({"key":key,"q":query,"image_type":"photo","orientation":"horizontal","safesearch":"true","per_page":20})
    try: doc=media.api("https://pixabay.com/api/?"+params,"pixabay.com")
    except Exception: raise ValueError("Pixabay source unavailable") from None
    for p in doc.get("hits",[]):
        if p.get("id") in used or not p.get("user") or p.get("imageWidth",0)<1000 or p.get("imageHeight",0)<563: continue
        source=media.safe_url(p["pageURL"],{"pixabay.com"})
        url=media.safe_url(p["largeImageURL"],{"cdn.pixabay.com","pixabay.com"})
        return {"source":"Pixabay","sourcePage":source,"author":p["user"],"license":"Pixabay Content License",
            "licenseUrl":"https://pixabay.com/service/license-summary/","sourceImage":url,"subject":query,"sourceId":p["id"]},media.fetch(url,{"cdn.pixabay.com","pixabay.com"})
    raise ValueError("no candidate")

def collect(targets,out,per_city,max_seconds):
    out=out.resolve()
    # Candidate staging cannot be a public asset path.
    if out.is_relative_to((HERE.parent/"public").resolve()): raise ValueError("use a private review directory")
    out.mkdir(parents=True,exist_ok=True)
    assets=[];coverage=[];hashes=set();sources=set();ids={"Pexels":set(),"Pixabay":set()}
    deadline=time.monotonic()+max_seconds
    for target in targets:
        target=validate_target(target);count=0
        identity={k:target[k] for k in ("countryCode","slug","city")}
        query=target["city"]+" "+target["country"]
        excluded={file_key(v) for v in target.get("rejectedCommonsFiles",[])}
        def add(info,raw):
            nonlocal count
            if commons_source_key(info["sourcePage"]) in excluded:return
            data=media.convert(raw);digest=hashlib.sha256(data).hexdigest()
            if info["sourcePage"] in sources or digest in hashes:return
            filename=target["countryCode"].lower()+"/"+target["slug"]+"/"+digest+".webp"
            path=out/filename;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
            assets.append({**info,**identity,"file":filename,"sha256":digest,"bytes":len(data),"width":960,"height":540,
              "modifications":"Cropped to 16:9, resized and encoded as WebP; metadata removed.",
              "reviewStatus":"candidate","reviewNote":"Verify exact city subject, original rights and redistribution before publication."})
            hashes.add(digest);sources.add(info["sourcePage"]);count+=1
            if "sourceId" in info and info["source"] in ids:ids[info["source"]].add(info["sourceId"])
        if time.monotonic()<deadline:
            try:add(*media.commons_candidate(target["wikipediaTitle"]))
            except (OSError,ValueError,KeyError,IndexError,TypeError):pass
        for file in target.get("commonsCandidates",[]):
            if count>=per_city or time.monotonic()>=deadline:break
            if file_key(file) in excluded:continue
            try:add(*media.commons_candidate(query,file=file))
            except (OSError,ValueError,KeyError,IndexError,TypeError):pass
            time.sleep(.7)
        if count<per_city and time.monotonic()<deadline:
            try:titles=commons_titles(target,per_city,deadline)
            except (OSError,ValueError,KeyError,IndexError,TypeError):titles=[]
            for title in titles:
                if count>=per_city or time.monotonic()>=deadline:break
                try:add(*media.commons_candidate(query,file=title))
                except (OSError,ValueError,KeyError,IndexError,TypeError):pass
                time.sleep(.7)
        for provider,env,fn in (("Pexels","PEXELS_API_KEY",media.pexels_candidate),("Pixabay","PIXABAY_API_KEY",pixabay_candidate)):
            if not os.environ.get(env):continue
            for _ in range(per_city-count):
                if count>=per_city or time.monotonic()>=deadline:break
                try:add(*fn(query,ids[provider]))
                except (OSError,ValueError,KeyError,IndexError,TypeError):break
                time.sleep(.7)
        coverage.append({**identity,"candidateCount":count,"requested":per_city})
        print("DESTINATION_CANDIDATES",target["slug"],count,"of",per_city,flush=True)
    report={"version":1,"publicationAutomatic":False,"assets":assets,"coverage":coverage}
    (out/"candidate-manifest.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    return report

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--targets",type=pathlib.Path,default=HERE/"task08-destination-photo-targets.json")
    p.add_argument("--output",type=pathlib.Path,required=True)
    p.add_argument("--per-city",type=int,default=2,choices=range(1,11))
    p.add_argument("--max-seconds",type=int,default=480,choices=range(60,901))
    args=p.parse_args()
    targets=json.loads(args.targets.read_text(encoding="utf-8"))
    if not isinstance(targets,list) or not 1<=len(targets)<=40: p.error("invalid bounded target list")
    if len({(t["countryCode"],t["slug"]) for t in targets})!=len(targets):p.error("duplicate target")
    report=collect(targets,args.output,args.per_city,args.max_seconds)
    print(json.dumps({"candidates":len(report["assets"]),"approved":0,"published":0,"coverage":report["coverage"]},ensure_ascii=False))
    if not report["assets"]:raise SystemExit("No licensed review candidates retrieved; do not publish.")
if __name__=="__main__":main()
