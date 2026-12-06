"""Read-only release browser QA. Never send a supplier request or submit a booking."""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import expect, sync_playwright

PREVIEW="https://gth-pro-preview-20261126.p13780811.workers.dev"
PRODUCTION="https://www.gthproglobal.com"
NATIVE="https://tpwidg.com/wl_web/main.js?wl_id=23459"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

opener=urllib.request.build_opener(NoRedirect())

def verify(origin, headers):
    assert origin in (PREVIEW,PRODUCTION)
    assert not headers or origin==PREVIEW
    assert not headers or set(headers)=={"CF-Access-Client-Id","CF-Access-Client-Secret"}
    host=urlsplit(origin).netloc
    departure=(datetime.now(timezone.utc)+timedelta(days=12)).date()
    token="BOM"+departure.strftime("%d%m")+"GOI3"
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        try:
            for width in (390,1440):
                for path in ("/flights","/app/flights"):
                    context=browser.new_context(viewport={"width":width,"height":900},service_workers="block")
                    native_attempt=[]
                    def route_readonly(route):
                        req=route.request
                        u=urlsplit(req.url)
                        if req.url==NATIVE and req.resource_type=="script":
                            native_attempt.append(req.url)
                        # All third-party requests are aborted before network. No Access headers can leave GTH.
                        if req.method not in ("GET","HEAD") or u.scheme!="https" or u.netloc!=host or u.path.startswith(("/api/","/go/")):
                            return route.abort()
                        if headers:
                            response=route.fetch(headers={**req.headers,**headers},max_redirects=0,timeout=25000)
                            return route.fulfill(response=response)
                        return route.continue_()
                    context.route("**/*",route_readonly)
                    try:
                        page=context.new_page()
                        response=page.goto(origin+path,wait_until="domcontentloaded",timeout=60000)
                        assert response and response.status==200 and page.url==origin+path
                        nav=page.get_by_role("navigation",name="Flight search and fare comparison")
                        expect(nav.get_by_role("link",name="Search Flights",exact=True)).to_be_visible()
                        expect(page.locator("#tpwl-search")).to_be_visible()
                        expect(page.locator("#tpwl-tickets")).to_have_count(1)
                        deadline=time.monotonic()+20
                        while not native_attempt and time.monotonic()<deadline:
                            page.wait_for_timeout(100)
                        assert native_attempt, "Native WL23459 script did not initialize"
                        nav.get_by_role("link",name="Compare Fares",exact=True).click()
                        expect(page.locator("#flight-comparison form")).to_be_visible(timeout=25000)
                        expect(page.locator("#tpwl-search")).to_have_count(0)
                        expect(page.locator("#flight-comparison input[name='engine']")).to_have_value("trip")
                        response=page.goto(origin+path+"?flightSearch="+token+"#flight-search",wait_until="domcontentloaded",timeout=60000)
                        assert response and response.status==200
                        link=page.get_by_role("navigation",name="Flight search and fare comparison").get_by_role("link",name="Compare Fares",exact=False)
                        expect(link).to_be_visible()
                        target=urlsplit(link.get_attribute("href"))
                        query=parse_qs(target.query)
                        assert target.scheme=="https" and target.netloc=="www.trip.com" and target.path=="/flights/showfarefirst"
                        for k,v in {"dcity":"bom","acity":"goi","ddate":departure.isoformat(),"quantity":"3","triptype":"ow","class":"y"}.items():
                            assert query.get(k)==[v], "Flight handoff field mismatch: "+k
                        assert query.get("Allianceid") and query.get("SID"), "Missing affiliate attribution"
                        expect(link).to_have_attribute("target","_blank")
                        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2")
                        print("GTH_FLIGHT_FIRST_PARTY_CONTRACT_OK",path,width,flush=True)
                    finally:
                        context.close()
            # Basic cross-surface first-party smoke, without external network or submission.
            context=browser.new_context(service_workers="block")
            def first_party(route):
                req=route.request
                u=urlsplit(req.url)
                if req.method not in ("GET","HEAD") or u.scheme!="https" or u.netloc!=host or u.path.startswith(("/api/","/go/")):
                    return route.abort()
                if headers:
                    return route.fulfill(response=route.fetch(headers={**req.headers,**headers},max_redirects=0,timeout=25000))
                return route.continue_()
            context.route("**/*",first_party)
            try:
                page=context.new_page()
                for path in ("/","/app","/destinations/new-york-city?country=United%20States"):
                    response=page.goto(origin+path,wait_until="domcontentloaded",timeout=60000)
                    assert response and response.status==200 and page.url==origin+path
                    assert "application error" not in page.title().lower()
                    if path.startswith("/destinations/"):
                        assert "new york" in page.title().lower() and "not found" not in page.title().lower()
                    print("GTH_FIRST_PARTY_SMOKE_OK",path,flush=True)
            finally:
                context.close()
        finally:
            browser.close()

def preview():
    account=os.environ.get("CLOUDFLARE_ACCOUNT_ID","")
    token=os.environ.get("CLOUDFLARE_API_TOKEN","")
    assert re.fullmatch(r"[a-fA-F0-9]{32}",account) and token
    base="/accounts/"+account
    worker="gth-pro-preview-20261126"
    def api(method,path,body=None):
        req=urllib.request.Request("https://api.cloudflare.com/client/v4"+path,
            headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"},
            data=None if body is None else json.dumps(body).encode(),method=method)
        try:
            with opener.open(req,timeout=25) as response:
                data=json.load(response)
        except urllib.error.HTTPError as e:
            raise RuntimeError("Cloudflare Access API HTTP "+str(e.code)) from None
        if not data.get("success"):
            raise RuntimeError("Cloudflare Access API rejected request")
        return data["result"]
    meta=api("GET",base+"/workers/workers/"+worker)
    assert meta.get("name")==worker
    apps=api("GET",base+"/access/apps?per_page=100")
    # Fail closed if the account inventory may be truncated.
    assert isinstance(apps,list) and len(apps)<100
    matches=[a for a in apps if a.get("name")=="GTH PRO private preview 20261126" and any(d.get("type")=="worker" and d.get("worker_id")==meta.get("id") for d in a.get("destinations",[]))]
    assert len(matches)==1
    aid=matches[0]["id"]
    policy_path=base+"/access/apps/"+aid+"/policies"
    policies=api("GET",policy_path)
    assert len(policies)==1 and policies[0].get("decision")=="allow" and len(policies[0].get("include",[]))==1 and policies[0]["include"][0].get("email")
    original=policies[0]
    def anonymous_challenge():
        try:
            with opener.open(PREVIEW+"/",timeout=25):
                raise RuntimeError("Anonymous preview unexpectedly accessible")
        except urllib.error.HTTPError as e:
            assert e.code==302 and (urlsplit(e.headers.get("Location","")).hostname or "").endswith(".cloudflareaccess.com")
    anonymous_challenge()
    sid=pid=None
    try:
        result=api("POST",base+"/access/service_tokens",{"name":"GTH preview QA "+os.environ["GITHUB_RUN_ID"],"duration":"15m"})
        sid=result["id"]
        cid,secret=result["client_id"],result["client_secret"]
        print("::add-mask::"+cid,flush=True)
        print("::add-mask::"+secret,flush=True)
        rule=api("POST",policy_path,{"name":"Temporary isolated QA "+os.environ["GITHUB_RUN_ID"],"decision":"non_identity","include":[{"service_token":{"token_id":sid}}],"precedence":int(original.get("precedence") or 1)+1})
        pid=rule["id"]
        assert rule.get("decision")=="non_identity"
        check=api("GET",policy_path)
        assert any(p.get("id")==pid and p.get("decision")=="non_identity" and p.get("include")==[{"service_token":{"token_id":sid}}] for p in check)
        headers={"CF-Access-Client-Id":cid,"CF-Access-Client-Secret":secret}
        for _ in range(12):
            try:
                with opener.open(urllib.request.Request(PREVIEW+"/",headers=headers),timeout=25) as res:
                    if res.status==200:
                        break
            except urllib.error.HTTPError as e:
                if e.code not in (302,401,403,503):
                    raise RuntimeError("Preview readiness HTTP "+str(e.code)) from None
            time.sleep(5)
        else:
            raise RuntimeError("Protected preview authentication/readiness failed")
        verify(PREVIEW,headers)
    finally:
        errors=[]
        for path in ([policy_path+"/"+pid] if pid else [])+([base+"/access/service_tokens/"+sid] if sid else []):
            try:
                api("DELETE",path)
            except Exception:
                errors.append("cleanup")
        final=api("GET",policy_path)
        if len(final)!=1 or final[0].get("id")!=original.get("id") or final[0].get("decision")!="allow" or final[0].get("include")!=original.get("include"):
            errors.append("policy")
        if errors:
            raise RuntimeError("Protected Access cleanup requires operator review")
        anonymous_challenge()
        print("GTH_PROTECTED_ACCESS_CLEANUP_OK",flush=True)

if __name__=="__main__":
    if sys.argv[1:]==["preview"]:
        preview()
    elif sys.argv[1:]==["production"]:
        verify(PRODUCTION,{})
    else:
        raise SystemExit("Expected preview or production")
