#!/usr/bin/env python3
"""Bounded public health check; no database credentials or direct writes."""
import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, HTTPRedirectHandler, build_opener

ORIGIN = "https://www.gthproglobal.com"
ROUTES = (
    "/api/tender?scope=world&country=IN",
    "/api/real-estate/registry-preview?q=Mumbai",
)
MAX_BYTES = 128000

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def check(route, opener):
    request = Request(ORIGIN + route, headers={
        "User-Agent": "GTH-Release-Audit/1.0",
        "Accept": "application/json",
    })
    try:
        with opener.open(request, timeout=12) as response:
            if response.status != 200:
                raise ValueError(f"{route}: HTTP {response.status}")
            body = response.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                raise ValueError(f"{route}: response too large")
            payload = json.loads(body)
            if not isinstance(payload, dict) or payload.get("error") or not isinstance(payload.get("items"), list) or not payload["items"]:
                raise ValueError(f"{route}: invalid or empty items")
            print(route, len(payload["items"]), response.headers.get("X-GTH-Read-Cache", "ORIGIN"))
    except HTTPError as exc:
        raise ValueError(f"{route}: HTTP {exc.code}") from None
    except (URLError, TimeoutError):
        raise ValueError(f"{route}: network or timeout") from None

def main():
    opener = build_opener(NoRedirect())
    for route in ROUTES:
        check(route, opener)

if __name__ == "__main__":
    main()
