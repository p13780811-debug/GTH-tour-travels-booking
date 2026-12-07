"""Protected mobile and desktop acceptance for the featured Destinations default."""
import json
import re
import urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright

FEATURED = {"London", "Tokyo", "New York", "Paris", "Dubai", "Singapore", "Mumbai",
            "Bali", "Maldives", "Kolkata", "Goa"}

def verify_featured_destinations(origin, headers, directory):
    parsed = urllib.parse.urlsplit(origin)
    preview = "gth-pro-preview-20261126.p13780811.workers.dev"
    public = "www.gthproglobal.com"
    assert parsed.scheme == "https" and parsed.hostname in (preview, public)
    assert parsed.netloc == parsed.hostname and not parsed.path and not parsed.query and not parsed.fragment
    # No Access headers may ever be used against a public verification endpoint.
    assert parsed.hostname == preview or not headers
    output = Path(directory)
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        for width in (390, 1440):
            context = browser.new_context(viewport={"width": width, "height": 900}, has_touch=width < 500)
            # Do not propagate short-lived Access credentials past the protected Worker origin.
            def route_request(route):
                url = urllib.parse.urlsplit(route.request.url)
                if url.scheme != "https" or url.netloc != parsed.hostname or route.request.method != "GET":
                    return route.abort()
                return route.continue_(headers={**route.request.headers, **headers})
            context.route("**/*", route_request)
            page = context.new_page()
            response = page.goto(origin + "/destinations", wait_until="domcontentloaded", timeout=45000)
            assert response.ok and urllib.parse.urlsplit(page.url).path == "/destinations"
            featured = page.get_by_role("region", name="Featured destination guides", exact=True)
            featured.wait_for()
            cards = featured.locator("article")
            assert cards.count() == len(FEATURED)
            labels = set(cards.locator("h2").all_text_contents())
            assert labels == FEATURED, labels
            photos = cards.locator("img").evaluate_all("""async imgs => {
              await Promise.all(imgs.map(img => {img.loading = 'eager'; return img.decode();}));
              return imgs.map(img => ({src: new URL(img.currentSrc).pathname,
                width: img.naturalWidth, height: img.naturalHeight, alt: img.alt}));
            }""")
            assert len(photos) == len(FEATURED) == len({i["src"] for i in photos})
            assert all(i["width"] >= 640 and i["height"] >= 350 and i["alt"] for i in photos), photos
            assert all(re.fullmatch(r"/images/[^?#]+\.webp", i["src"]) for i in photos), photos
            credits = featured.locator("details[data-photo-credits]")
            assert credits.count() == 1 and credits.get_attribute("open") is None
            assert cards.get_by_text("Cropped to", exact=False).count() == 0
            credits.locator("summary").click()
            for card in cards.all():
                source = card.get_attribute("data-photo-source")
                assert source and source.startswith("https://")
                entry = credits.locator("li").filter(has=page.locator(f'a[href="{source}"]'))
                assert entry.count() == 1 and entry.is_visible()
                assert entry.locator("a").count() == 2 and entry.locator("a").nth(1).get_attribute("href").startswith("https://")
            credits.locator("summary").click()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2")
            page.screenshot(path=str(output / f"featured-{width}.png"), full_page=True, timeout=25000)
            browse = page.get_by_role("link", name="Browse all cities A–Z")
            assert browse.get_attribute("href") == "/destinations?sort=name#discover"
            browse.click()
            # Next client navigation may update the fragment separately without
            # a new document-load event; require the actual URL and settled UI.
            def az_url(url):
                target = urllib.parse.urlsplit(url)
                return target.path == "/destinations" and urllib.parse.parse_qs(target.query).get("sort") == ["name"]
            try:
                page.wait_for_url(az_url, wait_until="domcontentloaded", timeout=35000)
                directory = page.get_by_role("heading", name="Explore destinations", exact=True)
                directory.wait_for(state="visible", timeout=25000)
                if width < 1024:
                    # Small screens deliberately keep the real sort/select in a closed details panel.
                    page.locator("#discover details summary").filter(has_text="Refine your search").click()
                sorter = page.locator('#discover select[name="sort"]:visible')
                sorter.wait_for(state="visible", timeout=12000)
                assert sorter.count() == 1
                assert sorter.input_value() == "name"
                page.locator('#discover article').nth(17).wait_for(state="attached", timeout=25000)
                assert page.locator('#discover article').count() == 18
                # The settled directory may still offer a secondary featured
                # guides rail. Only the Featured *landing heading* identifies a
                # stale landing/fallback; the real directory above is required.
                page.get_by_role("heading", name="Featured Destinations", level=1, exact=True).wait_for(state="hidden", timeout=12000)
            except Exception:
                print("PR299_AZ_FAILED", urllib.parse.urlsplit(page.url).path, urllib.parse.urlsplit(page.url).query, flush=True)
                raise
            page.goto(origin + "/destinations", wait_until="domcontentloaded")
            search = page.get_by_role("search", name="Search the worldwide destination catalog")
            search.get_by_role("searchbox").fill("Goa")
            search.get_by_role("button", name="Search", exact=True).click()
            page.wait_for_url(re.compile(r"/destinations/(?:search\?|goa)"))
            context.close()
            print("PR299_FEATURED_BROWSER_OK", json.dumps({"width":width,"cards":len(photos),"az":18,"search":"Goa"}), flush=True)
        browser.close()
