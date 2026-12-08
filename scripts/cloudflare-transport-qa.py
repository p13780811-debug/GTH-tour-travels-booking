"""Exercise the protected transport preview and app booking screens without following affiliate handoffs."""
import datetime
import pathlib
import time
import urllib.error
import urllib.parse
import urllib.request

from playwright.sync_api import Error, expect, sync_playwright


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def verify_photo_cards(page, selector, count):
    photos = page.locator(selector)
    expect(photos).to_have_count(count)
    photos.evaluate_all("(images) => images.forEach(img => { img.loading = 'eager'; })")
    page.wait_for_function(
        "selector => [...document.querySelectorAll(selector)].every(img => img.complete && img.naturalWidth > 0)",
        arg=selector, timeout=25000,
    )
    sources = photos.evaluate_all("""(images) => images.map(img => {
        const url = new URL(img.currentSrc);
        return url.searchParams.get('url') || url.pathname;
    })""")
    assert len(set(sources)) == count, sources


def verify_transport(origin, headers, output):
    opener = urllib.request.build_opener(NoRedirect())

    def request(path):
        req = urllib.request.Request(origin + path, headers={
            "User-Agent": "GTH-Release-Audit/1.0", "Accept": "text/html", **headers,
        })
        try:
            with opener.open(req, timeout=25) as response:
                return response.status, response.headers
        except urllib.error.HTTPError as error:
            return error.code, error.headers

    for probe in ("/.env","/.git/config","/secret-files","/debug-endpoints","/source-control"):
        status, response_headers = request(probe)
        assert status == 404 and "no-store" in response_headers.get("Cache-Control", ""), (probe,status)
    print("PROBE_FILTER 5/5 PASS",flush=True)
    for path in ("/app", "/transport", "/train", "/bus", "/ferry", "/transfers", "/mobility", "/app/hotels", "/app/hotels?directory=1"):
        for attempt in range(4):
            status, response_headers = request(path)
            if status not in (401, 403):
                break
            time.sleep(3)
        assert status == 200, (path, status, response_headers.get("Content-Type"),
                               response_headers.get("cf-mitigated"), response_headers.get("cf-ray"))
        # Test the immutable shell with a fresh service-token HTTP request,
        # which does not retain browser cookies. Keep the credential/RSC
        # bypass in the Worker unchanged.
        if path == "/app/hotels":
            outcome = response_headers.get("X-GTH-Preview-Hotel-Shell", "missing")
            shell = response_headers.get("X-GTH-Static-Shell")
            print("HOTEL_STATIC_SHELL_DIAGNOSTIC", outcome, shell, flush=True)
            assert "private" in response_headers.get("Cache-Control", "") and "no-store" in response_headers.get("Cache-Control", "")
            if outcome == "credentials":
                # Access may attach credentials even to a fresh service-token
                # request. Preserve the production bypass. Verify the actual
                # immutable asset through the same protected origin instead.
                assert shell != "build", "Credential-bearing request must not serve anonymous shell"
                asset_path = "/__gth_static_shells/app__hotels.gth-html"
                req = urllib.request.Request(origin + asset_path, headers={
                    "User-Agent": "GTH-Release-Audit/1.0", **headers,
                })
                with opener.open(req, timeout=25) as asset:
                    content = asset.read(1500001)
                    assert asset.status == 200 and len(content) <= 1500000
                    assert content.lower().startswith(b"<!doctype html>") and b"</html>" in content
                    assert b"Find hotels" in content and b"app-stay-collections" in content
                    assert "noindex" in asset.headers.get("X-Robots-Tag", "")
                print("HOTEL_STATIC_ASSET protected artifact PASS; authenticated runtime checked separately", flush=True)
            else:
                assert outcome == "served" and shell == "build", ("Fresh hotel shell missing", outcome, shell)
                print("HOTEL_STATIC_SHELL fresh request PASS", flush=True)
        if path == "/app/hotels?directory=1":
            assert response_headers.get("X-GTH-Static-Shell") != "build", "Directory query must bypass booking shell"
        print("TRANSPORT_ROUTE", path, status, flush=True)

    def handoff(query, expected_hosts):
        status, response_headers = request("/go/transport/reserve?" + urllib.parse.urlencode(query))
        target = urllib.parse.urlparse(urllib.parse.urljoin(origin, response_headers.get("Location", "")))
        assert status == 303 and target.hostname in expected_hosts, (status, target.hostname)
        assert "no-store" in response_headers.get("Cache-Control", "")
        assert "noindex" in response_headers.get("X-Robots-Tag", "")
        return target

    date = (datetime.datetime.now(datetime.timezone.utc).date() + datetime.timedelta(days=1)).isoformat()
    query = {"mode":"train", "from":"Bangkok", "to":"Chiang Mai", "date":date, "people":"2"}
    target = handoff(query, ("transport.gthproglobal.com", "12go.asia"))
    assert target.path == "/en/train/bangkok/chiang-mai"
    itinerary = urllib.parse.parse_qs(target.query)
    assert itinerary.get("date") == [date] and itinerary.get("people") == ["2"]
    print("TRANSPORT_HANDOFF Asia", target.hostname, flush=True)
    transfer=handoff({**query,"mode":"transfer","from":"Mumbai","to":"Pune"},("transport.gthproglobal.com",))
    assert transfer.path=="/en/taxi/mumbai/pune" and urllib.parse.parse_qs(transfer.query)=={"date":[date],"people":["2"]}
    print("TRANSPORT_HANDOFF Mumbai Pune branded prefill PASS",flush=True)
    target = handoff({**query, "option":"alternative"}, ("tp.media", "www.klook.com"))
    print("TRANSPORT_HANDOFF Asia alternative", target.hostname, flush=True)
    target = handoff({**query, "from":"London", "to":"Edinburgh"},
                     ("tp.media", "www.klook.com", "www.omio.co.uk", "www.raileurope.com"))
    print("TRANSPORT_HANDOFF Europe", target.hostname, flush=True)
    for item in ("japan", "eurail", "swiss", "korail"):
        handoff({"pass":item}, ("tp.media", "www.klook.com"))
    print("TRANSPORT_HANDOFF rail passes 4/4", flush=True)
    target = handoff({**query, "from":"https://example.com"}, (urllib.parse.urlparse(origin).hostname,))
    assert target.path == "/transport" and target.query == "search=invalid"
    print("TRANSPORT_HANDOFF invalid input rejected", flush=True)

    later = (datetime.date.fromisoformat(date) + datetime.timedelta(days=2)).isoformat()
    for mode, fields, expected in (
        ("hotels", {"city":"Mumbai","start":date,"end":later}, "/hotels"),
        ("hotels", {"city":"Goa","start":date,"end":later}, "/r"),
        ("hotels", {"city":"Gwalior","start":date,"end":later}, "/hotels/gwalior-hotels-list-60089/"),
        ("ground", {"from":"Bangkok","to":"Chiang Mai","ground":"train","start":date}, "/go/transport/reserve"),
        ("flights", {"from":"BOM","to":"CCU","start":date}, "/go/transport/search"),
        ("tours", {"city":"Paris"}, "/tours"),
        ("tickets", {"city":"Wankhede"}, "/tickets"),
        ("flights", {"from":"BOM","to":"CCU","start":"2000-01-01"}, "/"),
    ):
        status, response_headers = request("/go/marketplace?" + urllib.parse.urlencode({"mode":mode, **fields}))
        assert status == 303 and urllib.parse.urlparse(response_headers["Location"]).path == expected, (mode, status)
        assert "no-store" in response_headers.get("Cache-Control", "")
        if mode == "hotels":
            target = urllib.parse.urlparse(response_headers["Location"])
            params = urllib.parse.parse_qs(target.query)
            if fields["city"] == "Mumbai":
                assert target.hostname == "hotel.gthproglobal.com"
                assert params["checkin"] == [date] and params["checkout"] == [later]
                assert params["currency"] == ["INR"] and "placeId" in params
            elif fields["city"] == "Goa":
                assert target.hostname == "tp.media"
                assert params["u"] == ["https://www.klook.com/destination/c178-goa/3-hotel/"]
            elif fields["city"] == "Gwalior":
                assert target.hostname == "www.trip.com" and params["Allianceid"] == ["11527727"]
        print("MARKETPLACE_HANDOFF", mode, expected, flush=True)

    destination = pathlib.Path(output)
    destination.mkdir(parents=True, exist_ok=True)
    sdk_url = "https://components.liteapi.travel/v1.0/sdk.umd.js"
    with opener.open(sdk_url, timeout=20) as response:
        sdk = response.read(4_000_001)
    assert 0 < len(sdk) <= 4_000_000, "Unexpected hotel SDK asset size"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for label, width, height in (("mobile", 390, 844), ("desktop", 1440, 1000)):
            context = browser.new_context(viewport={"width":width, "height":height},
                                          is_mobile=label=="mobile", has_touch=label=="mobile",
                                          service_workers="block")
            def intercept(route):
                try:
                    url = route.request.url
                    if url == sdk_url:
                        route.fulfill(status=200, content_type="application/javascript", body=sdk)
                    elif not url.startswith(origin + "/"):
                        route.abort()
                    elif headers:
                        response = route.fetch(headers={**route.request.headers, **headers},
                                               max_redirects=0, timeout=15000)
                        route.fulfill(response=response)
                    else:
                        route.continue_()
                except Error as error:
                    # Navigation can cancel prefetched images and route segments.
                    # Surface genuine network errors without failing on canceled requests.
                    if not any(message in str(error) for message in (
                        "Route is already handled", "Target page, context or browser has been closed",
                        "net::ERR_ABORTED", "Request context disposed",
                    )):
                        raise

            context.route("**/*", intercept)
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(type(error).__name__))
            assert page.goto(origin + "/transport", wait_until="domcontentloaded", timeout=45000).status == 200
            expect(page.get_by_role("heading", name="Book your next journey.")).to_be_visible()
            expect(page.get_by_role("button", name="Trains", exact=True)).to_have_attribute("aria-pressed", "true")
            page.get_by_role("button", name="Buses", exact=True).click()
            expect(page.get_by_role("button", name="Buses", exact=True)).to_have_attribute("aria-pressed", "true")
            page.get_by_role("button", name="Transfers", exact=True).click()
            expect(page.get_by_role("button", name="Find Transfers", exact=True)).to_be_visible()
            expect(page.locator('form[action="/go/transport/reserve"] button[type=submit]')).to_have_count(1)
            page.get_by_role("button", name="Trains", exact=True).click()
            page.locator("input[name=from]").fill("Mumbai")
            page.locator("input[name=to]").fill("Pune")
            page.get_by_role("button", name="Swap origin and destination").click()
            expect(page.locator("input[name=from]")).to_have_value("Pune")
            page.get_by_role("button", name="Tomorrow").click()
            expect(page.locator("input[name=date]")).to_have_value(date)
            page.get_by_role("button", name="Add passenger").click()
            expect(page.locator("output")).to_have_text("2")
            page.get_by_role("button", name="Japan & Korea").click()
            expect(page.get_by_role("heading", name="Tokyo to Kyoto")).to_be_visible()
            page.get_by_role("button", name="Europe & UK").click()
            expect(page.get_by_role("heading", name="London to Edinburgh")).to_be_visible()
            page.get_by_role("button", name="Rail Passes", exact=True).click()
            expect(page.get_by_role("link", name="Compare rail passes")).to_be_visible()
            page.get_by_role("button", name="Trains", exact=True).click()
            page.get_by_text("Are the displayed fares live?", exact=True).click()
            expect(page.get_by_text("The route cards use published reference fares", exact=False)).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), label
            assert not errors, (label, errors)
            page.evaluate("window.scrollTo(0, 0)")
            page.screenshot(path=str(destination / f"gth-transport-{label}-{width}.png"),
                            full_page=True, animations="disabled", timeout=25000)
            print("TRANSPORT_BROWSER", label, width, "PASS", flush=True)
            hotel_response=page.goto(origin + "/app/hotels", wait_until="domcontentloaded",timeout=45000)
            assert hotel_response and hotel_response.status==200, ("app hotels",hotel_response.status if hotel_response else None)
            # An existing Chromium context can carry authentication/session
            # cookies. The Worker deliberately bypasses the static shell for
            # these requests. Require actual booking UI below, not a cache hit.
            print("HOTEL_BROWSER_RENDER", label, "build" if hotel_response.headers.get("x-gth-static-shell")=="build" else "framework", flush=True)
            expect(page.get_by_role("heading", name="Find hotels", level=1)).to_be_visible()
            frame = page.locator('[data-gth-hosted-hotel-search="true"]')
            expect(frame).to_have_count(1)
            expect(frame).to_be_visible(timeout=25000)
            expect(page.get_by_role("link", name="Browse hotel directory")).to_have_attribute("href", "/app/hotels?directory=1")
            iframe_top = frame.evaluate("element => element.getBoundingClientRect().top")
            assert 0 <= iframe_top < 260, (label, iframe_top)
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), label
            destination_link = page.get_by_role("link", name="Mumbai India")
            expect(destination_link).to_have_attribute("href", "/app/hotels?city=Mumbai&country=IN")
            page.get_by_text("How do I know if a room is refundable?", exact=True).click()
            expect(page.get_by_text("Check the selected rate’s cancellation deadline", exact=False)).to_be_visible()
            page.evaluate("window.scrollTo(0, 0)")
            try:
                expect(frame.get_by_role("link", name="Find rooms", exact=True)).to_be_visible(timeout=25000)
                assert urllib.parse.urlparse(frame.get_by_role("link", name="Find rooms", exact=True).get_attribute("href")).hostname == "hotel.gthproglobal.com"
                expect(page.get_by_role("link", name="Beach breaks Goa, India")).to_have_attribute(
                    "href", "/app/hotels?city=Goa&country=IN")
                verify_photo_cards(page, '[aria-labelledby="app-stay-collections"] img, [aria-labelledby="app-hotel-cities"] img', 7)
                print("HOTEL_HOSTED_SEARCH_ENTRY", label, width, "PASS", flush=True)
            finally:
                page.screenshot(path=str(destination / f"gth-hotel-{label}-{width}.png"),
                                full_page=True, animations="disabled", timeout=25000)
            print("HOTEL_BROWSER", label, width, "PASS", flush=True)
            home = context.new_page()
            assert home.goto(origin + "/app", wait_until="domcontentloaded", timeout=35000).status == 200
            expect(home.get_by_role("heading", name="Book & explore")).to_be_visible()
            expect(home.locator('[data-marketplace-services] a[href="/transport"]')).to_have_count(1)
            verify_photo_cards(home, "[data-marketplace-services] img, #ecosystem-pillars img", 10)
            assert home.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), label
            home.screenshot(path=str(destination / f"gth-app-home-{label}-{width}.png"),
                            full_page=True, animations="disabled", timeout=25000)
            print("APP_HOME_BROWSER", label, width, "PASS", flush=True)
            for theme in ("day", "night"):
                home.evaluate("theme => localStorage.setItem('theme-mode', theme)", theme)
                for storefront in ("/app", "/", "/mega-aggregator"):
                    assert home.goto(origin + storefront, wait_until="domcontentloaded", timeout=35000).status == 200
                    home.wait_for_function("theme => document.documentElement.classList.contains('dark') === (theme === 'night')", arg=theme, timeout=12000)
                    if storefront == "/mega-aggregator":
                        gateway = home.locator('[data-gth-gateway="true"]')
                        expect(gateway.locator('[data-gateway-hero="true"]')).to_have_count(1)
                        expect(gateway.locator('#ecosystem-search form[role="search"]')).to_have_count(1)
                        expect(gateway.locator('#ecosystem-pillars article')).to_have_count(4)
                        home.wait_for_function("() => {const i=document.querySelector('[data-gateway-hero] img');return i&&i.complete&&i.naturalWidth>0;}")
                        # The actual carousel link depends on its selected slide.
                        # Pause autoplay through the real control after hydration,
                        # then require a successful user selection and visible link.
                        hero = gateway.locator('[data-gateway-hero="true"]')
                        pause = hero.get_by_role("button", name="Pause automatic hero", exact=True)
                        expect(pause).to_be_enabled(timeout=25000)
                        pause.click()
                        expect(hero.get_by_role("button", name="Resume automatic hero", exact=True)).to_have_attribute("aria-pressed", "true")
                        flights = hero.get_by_role("button", name="Show Flights image", exact=True)
                        flights.click()
                        expect(flights).to_have_attribute("aria-pressed", "true")
                        expect(hero.locator('[data-hero-slide="Flights"]')).to_have_attribute("aria-hidden", "false")
                        link = hero.get_by_role("link", name="Open Flights hub", exact=True)
                        expect(link).to_be_visible()
                        expect(link).to_have_attribute("href", "/flights")
                        expect(gateway.locator('#providers a[rel~=sponsored]')).to_have_count(5)
                        assert home.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), (storefront, theme, width)
                        home.screenshot(path=str(destination / f"gth-ecosystem-{width}-{theme}.png"), full_page=True, animations="disabled", timeout=25000)
                        print("ECOSYSTEM_BROWSER", width, theme, "PASS", flush=True)
                        continue
                    tabs = home.get_by_role("group", name="Booking categories")
                    if storefront == "/":
                        expect(tabs).to_have_count(0)
                        expect(home.locator("[data-marketplace-services]")).to_have_count(0)
                        expect(home.get_by_role("heading", name="Deals & offers")).to_have_count(0)
                        expect(home.get_by_role("navigation", name="Marketplace shortcuts")).to_have_count(0)
                        expect(home.locator("#pillars")).to_be_visible()
                        expect(home.get_by_role("region", name="GTH PRO app and Research Desk shortcuts")).to_be_visible()
                        assert home.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), (storefront, theme, width)
                        print("FLAGSHIP_HOME_BROWSER", width, theme, "PASS", flush=True)
                        continue
                    expect(tabs).to_be_visible()
                    for caption in ("Hotels", "Trains & Buses", "Flights", "Tours & Experiences", "Stadium Tickets"):
                        tab = tabs.get_by_role("button", name=caption, exact=True)
                        tab.click()
                        expect(tab).to_have_attribute("aria-pressed", "true")
                    expect(home.get_by_role("heading", name="Deals & offers")).to_be_visible()
                    assert home.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), (storefront, theme, width)
                    if label == "mobile":
                        dock = home.get_by_role("navigation", name="GTH PRO app navigation" if storefront == "/app" else "Marketplace shortcuts")
                        for shortcut in ("Home", "Search", "Deals", "Tickets", "Explore"):
                            expect(dock.get_by_role("link", name=shortcut, exact=True)).to_be_visible()
                    print("MARKETPLACE_BROWSER", storefront, width, theme, "PASS", flush=True)
            context.unroute_all(behavior="ignoreErrors")
            context.close()
        browser.close()
