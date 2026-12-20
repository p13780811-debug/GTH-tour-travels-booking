"""Read-only browser/SSR acceptance against the locally built candidate."""
import json
import urllib.request
from html.parser import HTMLParser
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3000"
SOCIAL = {
    "YouTube": "https://www.youtube.com/@GTHPROGlobal",
    "Instagram": "https://www.instagram.com/official.gthpro/",
    "LinkedIn": "https://www.linkedin.com/company/gthproglobal/",
    "Facebook": "https://www.facebook.com/profile.php?id=61595252305427",
}
class IdentityParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.buf = []
        self.scripts = []
    def handle_starttag(self, tag, attrs):
        if tag == "script" and dict(attrs).get("type") == "application/ld+json":
            self.active = True
            self.buf = []
    def handle_data(self, data):
        if self.active:
            self.buf.append(data)
    def handle_endtag(self, tag):
        if tag == "script" and self.active:
            self.scripts.append(json.loads("".join(self.buf)))
            self.active = False

def orgs(value):
    if isinstance(value, dict):
        if value.get("@type") == "Organization":
            yield value
        for v in value.values():
            yield from orgs(v)
    elif isinstance(value, list):
        for v in value:
            yield from orgs(v)

with urllib.request.urlopen(BASE + "/", timeout=60) as response:
    assert response.status == 200
    parser = IdentityParser()
    parser.feed(response.read().decode("utf-8"))
organizations = [o for script in parser.scripts for o in orgs(script)]
assert len(organizations) == 1, organizations
org = organizations[0]
assert org["@id"] == "https://www.gthproglobal.com/#organization", org["@id"]
assert org["url"] == "https://www.gthproglobal.com/"
assert org["logo"] == "https://www.gthproglobal.com/images/gth-logo.png"
assert org["sameAs"] == list(SOCIAL.values())
print("PASS: raw homepage HTML, one Organization, exact canonical identity/logo and sameAs")

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    try:
        for width in (390, 1440):
            for mode in ("day", "night"):
                ctx = browser.new_context(viewport={"width": width, "height": 844},
                                          color_scheme="light" if mode == "day" else "dark")
                ctx.add_init_script("localStorage.setItem('theme-mode', " + json.dumps(mode) + ")")
                # Never call analytics, ad, supplier or social endpoints during QA.
                ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE + "/") else route.abort())
                page = ctx.new_page()
                for path in ("/", "/about"):
                    res = page.goto(BASE + path, wait_until="domcontentloaded", timeout=90000)
                    assert res and res.ok, path
                    page.wait_for_function("(mode) => document.documentElement.classList.contains('dark') === (mode === 'night')", arg=mode)
                    nav = page.locator('footer nav[aria-label="GTH PRO Global official social profiles"]')
                    assert nav.count() == 1, (path, mode, width)
                    nav.scroll_into_view_if_needed()
                    assert nav.locator("a").count() == 4
                    for label, url in SOCIAL.items():
                        name = "GTH PRO Global on " + label
                        link = nav.get_by_role("link", name=name, exact=True)
                        assert link.count() == 1 and link.is_visible()
                        assert link.get_attribute("href") == url
                        assert link.get_attribute("target") == "_blank"
                        assert set(link.get_attribute("rel").split()) == {"noopener", "noreferrer", "me"}
                        assert link.get_attribute("title") == name
                        assert page.locator("footer a").evaluate_all("(nodes, url) => nodes.filter(n => n.getAttribute('href') === url).length", url) == 1
                        box = link.bounding_box()
                        assert box and box["width"] >= 44 and box["height"] >= 44
                        assert box["x"] >= -1 and box["x"] + box["width"] <= width + 1
                        link.focus()
                        assert link.evaluate("(el) => document.activeElement === el")
                        assert link.evaluate("(el) => getComputedStyle(el).outlineStyle !== 'none' || getComputedStyle(el).boxShadow !== 'none'")
                    print(f"PASS: {path} {width}px {mode}, exact unique links, accessible labels, keyboard focus, viewport fit")
                ctx.close()
    finally:
        browser.close()


# Footer surface regression: all public routes, breakpoints and themes.
from pathlib import Path
FOOTER_ROUTES = ("/destinations/tokyo?country=Japan", "/hotels", "/travel", "/about", "/flights", "/tender")
STYLE = """el => {
    const s = getComputedStyle(el);
    return {background: s.backgroundColor, image: s.backgroundImage,
        shadow: s.boxShadow, backdrop: s.backdropFilter,
        webkitBackdrop: s.webkitBackdropFilter || s.backdropFilter,
        borders: [s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth]};
}"""
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    try:
        for width in (390, 768, 1440):
            for mode in ("day", "night"):
                ctx = browser.new_context(viewport={"width": width, "height": 844},
                    color_scheme="light" if mode == "day" else "dark")
                ctx.add_init_script("localStorage.setItem('theme-mode', " + json.dumps(mode) + ")")
                ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE + "/") else route.abort())
                page = ctx.new_page()
                for path in FOOTER_ROUTES:
                    res = page.goto(BASE + path, wait_until="domcontentloaded", timeout=90000)
                    assert res and res.ok, (path, res.status if res else None)
                    page.wait_for_function("(mode) => document.documentElement.classList.contains('dark') === (mode === 'night')", arg=mode)
                    nav = page.locator('footer nav[aria-label="Ecosystem footer links"]')
                    assert nav.count() == 1
                    nav.scroll_into_view_if_needed()
                    page.wait_for_function("el => getComputedStyle(el).boxShadow === 'none'", arg=nav.element_handle())
                    style = nav.evaluate(STYLE)
                    assert style == {"background":"rgba(0, 0, 0, 0)", "image":"none",
                        "shadow":"none", "backdrop":"none", "webkitBackdrop":"none",
                        "borders":["0px"] * 4}, (path, width, mode, style)
                    assert nav.locator("h2").count() == 5
                    assert nav.locator("a").count() == 32
                    estate = nav.locator('a[href^="/real-estate"]')
                    assert estate.count() == 1 and estate.get_attribute("href") == "/real-estate/registry"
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
                    folder = Path("footer-qa")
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
