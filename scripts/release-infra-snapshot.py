import hashlib,json,os,sys,urllib.request,pathlib
root=pathlib.Path(os.environ["RUNNER_TEMP"])
account=os.environ["CLOUDFLARE_ACCOUNT_ID"]
def get(path):
    req=urllib.request.Request("https://api.cloudflare.com/client/v4"+path,headers={"Authorization":"Bearer "+os.environ["CLOUDFLARE_API_TOKEN"]})
    with urllib.request.urlopen(req,timeout=25) as r: d=json.load(r)
    assert d["success"]
    return d
def digest(obj):
    return hashlib.sha256(json.dumps(obj,sort_keys=True,separators=(",",":")).encode()).hexdigest()
zones=get("/zones?account.id="+account+"&name=gthproglobal.com")["result"]
assert len(zones)==1 and zones[0]["name"]=="gthproglobal.com"
zone=zones[0]["id"]
# The existing release token has zone and Worker-route read access,
# not DNS Records:Read. Do not change its permissions. Compare the
# exact authorized route inventory and stable public DNS records.
# No DNS write endpoint is called by this release.
import subprocess
routes=get("/zones/"+zone+"/workers/routes")
assert routes.get("result_info",{}).get("total_pages",1)<=1
records=[{k:r.get(k) for k in ("id","pattern","script")} for r in routes["result"]]
assert sorted(r["pattern"] for r in records if r["script"]=="gth-pro-production")==["gthproglobal.com/*","www.gthproglobal.com/*"]
records.sort(key=lambda x:x["id"])
def dig(host,kind):
    out=subprocess.check_output(["dig","+short","+time=3","+tries=2",host,kind],text=True,timeout=12)
    return sorted(x.strip() for x in out.splitlines() if x.strip())
dns={}
for host,kind in [("gthproglobal.com","NS"),("gthproglobal.com","MX"),("www.gthproglobal.com","CNAME"),("hotel.gthproglobal.com","CNAME"),("transport.gthproglobal.com","CNAME")]:
    dns[host+":"+kind]=dig(host,kind)
assert dns["gthproglobal.com:NS"]
print("DNS_PRIVATE_RECORD_LIST_UNAVAILABLE; public DNS and authorized routes compared")

settings=get("/accounts/"+account+"/workers/scripts/gth-pro-production/settings")["result"]
bindings=settings.get("bindings")
assert isinstance(bindings,list) and bindings
safe=[{k:b.get(k) for k in ("name","type","class_name","script_name","service","environment","namespace_id","id","bucket_name","database_id","queue","index_name")} for b in bindings]
added={"NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED","NEXT_PUBLIC_TRAVEL_SUPABASE_URL","NEXT_PUBLIC_TRAVEL_SUPABASE_ANON_KEY"}
isolated=[b for b in safe if b["name"] in added]
# The verified PR314 upload added these three authorized settings.
# A version rollback can restore the prior application without
# deleting script-level binding metadata. Accept only the exact
# authorized set (or none); never remove or trust unknown bindings.
names={b["name"] for b in isolated}
assert len(isolated)==len(names),"Duplicate Travel binding metadata"
assert all(b["type"]=="secret_text" for b in isolated),"Unexpected Travel binding type"
if sys.argv[1]=="before":
    assert names==added,"Expected existing dual database bindings; no deploy"
    print("AUTHORIZED_TRAVEL_BINDINGS_BEFORE",len(isolated))
else:
    assert names==added and len(isolated)==3,"Missing authorized Travel bindings after deployment"
original=[b for b in safe if b["name"] not in added]
state={"public_dns":digest(dns),"routes":digest(records),"bindings":digest(sorted(original,key=lambda x:x["name"]))}
path=root/"gth-pr284-infra-before.json"
if sys.argv[1]=="before":
    path.write_text(json.dumps(state))
    print("PROTECTED_INFRA_SNAPSHOT_RECORDED")
else:
    assert json.loads(path.read_text())==state,"Public DNS, route or binding metadata changed"
    print("PUBLIC_DNS_ROUTES_AND_EXISTING_BINDINGS_UNCHANGED; three authorized Travel env bindings verified")
