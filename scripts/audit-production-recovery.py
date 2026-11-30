"""Bounded, read-only production recovery smoke audit; no credentials or writes."""
import json
import sys
import time
import urllib.error
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

ORIGIN = "https://www.gthproglobal.com"
PUBLIC = ("/", "/travel", "/hotels", "/flights", "/tours", "/activities",
          "/real-estate", "/real-estate/tools", "/tender", "/stadiums",
          "/tickets", "/destinations", "/maldives-elite-escape")
PRIVATE = ("/admin", "/app", "/real-estate/workspace", "/tender/assistant")
LIMIT = 2_000_000

class Metadata(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.canonical = []
        self.robots = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and "canonical" in attrs.get("rel", "").lower().split():
            self.canonical.append(attrs.get("href", ""))
        if tag == "meta" and attrs.get("name", "").lower() in ("robots", "googlebot"):
            self.robots.append(attrs.get("content", ""))

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

opener = urllib.request.build_opener(NoRedirect)
def get(path, accept):
    started = time.monotonic()
    req = urllib.request.Request(ORIGIN + path, headers={
        "User-Agent": "GTH-Public-Recovery-Audit/1.0",
        "Accept": accept,
    })
    try:
        with opener.open(req, timeout=15) as resp:
            body = resp.read(LIMIT + 1)
            if len(body) > LIMIT:
                raise ValueError("response exceeds audit size limit")
            return resp.status, resp.headers, body, round((time.monotonic()-started)*1000)
    except urllib.error.HTTPError as err:
        return err.code, err.headers, b"", round((time.monotonic()-started)*1000)

def exact_canonical(value, path):
    if not value:
        return False
    parsed = urllib.parse.urlsplit(urllib.parse.urljoin(ORIGIN + path, value))
    return (parsed.scheme == "https" and parsed.netloc == "www.gthproglobal.com"
            and (parsed.path.rstrip("/") or "/") == (path.rstrip("/") or "/")
            and not parsed.query and not parsed.fragment)

def noindex(headers, meta):
    return any("noindex" in v.lower() or "none" in [token.strip() for token in v.lower().split(",")]
               for v in [headers.get("X-Robots-Tag", ""), *meta.robots])

def audit():
    failures = []
    results = []
    for path in PUBLIC:
        try:
            status, h, body, ms = get(path, "text/html")
            meta = Metadata()
            meta.feed(body.decode("utf-8", errors="replace"))
            canonical_ok = len(meta.canonical) == 1 and exact_canonical(meta.canonical[0], path)
            indexed = not noindex(h, meta)
            if status != 200 or not canonical_ok or not indexed:
                failures.append("public metadata/status: " + path)
            results.append({"path": path, "status": status, "ms": ms,
                            "canonical_ok": canonical_ok, "indexable": indexed,
                            "cf_cache": h.get("CF-Cache-Status"),
                            "gth_cache": h.get("X-GTH-HTML-Cache")})
        except (OSError, ValueError) as err:
            failures.append(path + ": " + type(err).__name__)
    for path in ("/robots.txt", "/sitemap.xml", "/sitemap-index.xml"):
        try:
            status, h, body, ms = get(path, "*/*")
            if status != 200:
                failures.append(path + ": HTTP " + str(status))
            elif path == "/robots.txt":
                robots = body.decode("utf-8", errors="replace").lower()
                for private in PRIVATE:
                    if "disallow: " + private not in robots:
                        failures.append("missing robots exclusion: " + private)
                if "sitemap: " + ORIGIN.lower() + "/sitemap.xml" not in robots:
                    failures.append("robots missing canonical sitemap")
            else:
                root = ET.fromstring(body)
                expected = "sitemapindex" if path.endswith("-index.xml") else "urlset"
                if root.tag != "{http://www.sitemaps.org/schemas/sitemap/0.9}" + expected:
                    failures.append("invalid sitemap root: " + path)
                locs = [n.text or "" for n in root.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
                if not locs or any(not loc.startswith(ORIGIN + "/") and loc != ORIGIN for loc in locs):
                    failures.append("empty or noncanonical sitemap: " + path)
            results.append({"path": path, "status": status, "ms": ms,
                            "cf_cache": h.get("CF-Cache-Status"),
                            "gth_cache": h.get("X-GTH-Sitemap-Cache")})
        except (OSError, ValueError, ET.ParseError) as err:
            failures.append(path + ": " + type(err).__name__)
    for path in PRIVATE:
        try:
            status, h, body, ms = get(path, "text/html")
            meta = Metadata()
            meta.feed(body.decode("utf-8", errors="replace"))
            excluded = noindex(h, meta)
            if status == 200 and not excluded:
                failures.append("private page missing noindex: " + path)
            elif status not in (200, 301, 302, 303, 307, 308, 401, 403, 404, 410):
                failures.append("private HTTP status: " + path)
            results.append({"private": path, "status": status, "noindex": excluded, "ms": ms})
        except (OSError, ValueError) as err:
            failures.append(path + ": " + type(err).__name__)
    # One repeat of each reviewed public shell: diagnostic only, not a zone-wide hit rate.
    for path in ("/", "/travel", "/hotels", "/real-estate", "/stadiums", "/tickets"):
        try:
            status, h, _, ms = get(path, "text/html")
            results.append({"repeat": path, "status": status, "ms": ms,
                            "cf_cache": h.get("CF-Cache-Status"),
                            "gth_cache": h.get("X-GTH-HTML-Cache"),
                            "static_shell": h.get("X-GTH-Static-Shell")})
            if status != 200:
                failures.append("repeat HTTP " + str(status) + ": " + path)
        except (OSError, ValueError) as err:
            failures.append(path + ": " + type(err).__name__)
    print(json.dumps({"results": results, "failures": failures}, indent=2))
    return 1 if failures else 0

if __name__ == "__main__":
    sys.exit(audit())
