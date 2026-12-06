"""Real read-only footer acceptance on the existing protected preview or public origin."""
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

PREVIEW = "https://gth-pro-preview-20261126.p13780811.workers.dev"
PUBLIC = "https://www.gthproglobal.com"
SOCIAL = {
    "YouTube": "https://www.youtube.com/@GTHPROGlobal",
    "Instagram": "https://www.instagram.com/official.gthpro/",
    "LinkedIn": "https://www.linkedin.com/company/gthproglobal/",
    "Facebook": "https://www.facebook.com/profile.php?id=61595252305427",
}
FOOTER_ROUTES = ("/destinations/tokyo?country=Japan", "/hotels", "/travel", "/about", "/flights", "/tender")
STYLE = """el => {
    const s = getComputedStyle(el);
    return {background: s.backgroundColor, image: s.backgroundImage,
        shadow: s.boxShadow, backdrop: s.backdropFilter,
        webkitBackdrop: s.webkitBackdropFilter || s.backdropFilter,
        borders: [s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth]};
}"""

def verify_footer(base, access_headers=None, output="footer-live-qa"):
    assert base in (PREVIEW, PUBLIC)
    assert bool(access_headers) == (base == PREVIEW)
    if access_headers:
        assert set(access_headers) == {"CF-Access-Client-Id", "CF-Access-Client-Secret"}
    host = urlsplit(base).netloc
    def read_only(route):
        req = route.request
        parts = urlsplit(req.url)
        if req.method not in ("GET", "HEAD") or parts.scheme != "https" or parts.netloc != host or parts.path.startswith(("/go/", "/api/")):
            return route.abort()
        if not access_headers:
            return route.continue_()
        response = route.fetch(headers={**req.headers, **access_headers}, max_redirects=0, timeout=25000)
        return route.fulfill(response=response)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            for width in (390, 768, 1440):
                for mode in ("day", "night"):
                    ctx = browser.new_context(viewport={"width": width, "height": 844},
                        color_scheme="light" if mode == "day" else "dark", service_workers="block")
                    ctx.add_init_script("localStorage.setItem('theme-mode', " + json.dumps(mode) + ")")
                    ctx.route("**/*", read_only)
                    page = ctx.new_page()
                    for path in FOOTER_ROUTES:
                        res = page.goto(base + path, wait_until="domcontentloaded", timeout=90000)
                        assert res and res.status == 200 and page.url == base + path, (path, res.status if res else None)
                        page.wait_for_function("(mode) => document.documentElement.classList.contains('dark') === (mode === 'night')", arg=mode)
                        nav = page.locator('footer nav[aria-label="Ecosystem footer links"]')
                        assert nav.count() == 1
                        nav.scroll_into_view_if_needed()
                        page.wait_for_function("el => getComputedStyle(el).boxShadow === 'none'", arg=nav.element_handle())
                        style = nav.evaluate(STYLE)
                        assert style == {"background":"rgba(0, 0, 0, 0)", "image":"none",
                            "shadow":"none", "backdrop":"none", "webkitBackdrop":"none",
                            "borders":["0px"] * 4}, (path, width, mode, style)
                        social = page.locator('footer nav[aria-label="GTH PRO Global official social profiles"]')
                        assert social.count() == 1 and social.locator("a").count() == 4
                        for label, url in SOCIAL.items():
                            link = social.get_by_role("link", name="GTH PRO Global on " + label, exact=True)
                            assert link.is_visible() and link.get_attribute("href") == url
                        assert nav.locator("h2").count() == 5
                        assert nav.locator("a").count() == 35
                        for link in nav.locator("a").all():
                            assert link.is_visible() and link.get_attribute("href")
                            box = link.bounding_box()
                            assert box and box["x"] >= -1 and box["x"] + box["width"] <= width + 1
                            link.focus()
                            assert link.evaluate("el => document.activeElement === el")
                        # Compare the actual navbar with a same-document control:
                        # removing the footer override must not change navbar computed styles.
                        top = page.locator('nav[data-gth-shared-nav="true"]')
                        assert top.count() == 1
                        before = top.evaluate(STYLE)
                        folder = Path(output)
                        folder.mkdir(exist_ok=True)
                        key = path.split("?")[0].strip("/").replace("/", "-") + f"-{width}-{mode}"
                        nav.screenshot(path=str(folder / (key + "-after.png")), animations="disabled")
                        # A fresh DOM clone with the original pre-fix class list avoids
                        # transitions and React restoring a mutated class attribute.
                        original = nav.element_handle()
                        clone = original.evaluate_handle("""el => {
                            const copy = el.cloneNode(true);
                            copy.className = 'grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 xl:grid-cols-5';
                            el.replaceWith(copy);
                            return copy;
                        }""")
                        try:
                            baseline = clone.evaluate(STYLE)
                            # The original panel is proven by its opaque/tinted surface,
                            # visible shadow and bottom border. Chromium may already
                            # compute backdrop-filter as none in the original cascade.
                            # The corrected surface must still pass every strict check above.
                            assert baseline["shadow"] != "none", (path, width, mode, baseline)
                            assert baseline["background"] != "rgba(0, 0, 0, 0)", baseline
                            assert baseline["borders"][2] != "0px", baseline
                            assert top.evaluate(STYLE) == before
                            nav.screenshot(path=str(folder / (key + "-before.png")), animations="disabled")
                        finally:
                            clone.evaluate("(el, original) => el.replaceWith(original)", original)
                            clone.dispose()
                        assert nav.evaluate(STYLE) == style
                        assert top.evaluate(STYLE) == before
                        original.dispose()
                        print("PASS footer", path, width, mode, json.dumps({"before":baseline,"after":style,"navbar":before}))
                    ctx.close()
        finally:
            browser.close()

if __name__ == "__main__":
    verify_footer(PUBLIC)
