"""Browser regression suite. Runs only against the disposable loopback Next.js app."""
import contextlib
import json
import os
import re
import unittest
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("EXOWN_BROWSER_BASE_URL", "http://127.0.0.1:3100").rstrip("/")
if os.getenv("EXOWN_BROWSER_TEST") != "1" or BASE != "http://127.0.0.1:3100":
    raise RuntimeError("Browser tests require explicit local test mode on port 3100.")

ARTIFACTS = Path("test-artifacts")
ARTIFACTS.mkdir(exist_ok=True)
WIDTHS = (320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920)


class BrowserRegression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.runner = sync_playwright().start()
        cls.browser = cls.runner.chromium.launch(args=["--enable-unsafe-swiftshader"])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.runner.stop()

    @contextlib.contextmanager
    def page(self, name, width=390, height=844, **options):
        context = self.browser.new_context(
            viewport={"width": width, "height": height},
            reduced_motion="reduce", service_workers="block", **options
        )
        # No Google/Firebase, Razorpay, Cloudinary, or other external requests.
        context.route("**/*", lambda route: route.continue_()
                      if urlsplit(route.request.url).netloc == "127.0.0.1:3100"
                      else route.abort())
        context.tracing.start(screenshots=True, snapshots=True)
        page = context.new_page()
        errors = []
        failures = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda response: failures.append(
            {"url": response.url, "status": response.status}
        ) if response.status >= 500 and response.url.startswith(BASE + "/") else None)
        try:
            yield page
            self.assertEqual(errors, [], "Uncaught browser exceptions")
            self.assertEqual(failures, [], "Local server 5xx responses")
        except BaseException:
            try:
                page.screenshot(path=str(ARTIFACTS / (name + ".png")), full_page=True, timeout=5000)
            except Exception:
                pass
            (ARTIFACTS / (name + ".json")).write_text(json.dumps({
                "url": page.url, "errors": errors, "server_failures": failures
            }, indent=2))
            context.tracing.stop(path=str(ARTIFACTS / (name + ".zip")))
            raise
        else:
            context.tracing.stop()
        finally:
            context.close()

    def visit(self, page, path):
        response = page.goto(BASE + path, wait_until="domcontentloaded", timeout=45000)
        self.assertIsNotNone(response)
        self.assertLess(response.status, 400, path)
        expect(page.locator("#main-content")).to_be_visible(timeout=15000)

    def assert_no_overflow(self, page):
        result = page.evaluate("""() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth
        })""")
        self.assertLessEqual(max(result["document"], result["body"]), result["viewport"] + 1, result)

    def test_01_responsive_public_pages(self):
        for width in WIDTHS:
            for path, key in (("/", "home"), ("/search?campus=lpu", "search"), ("/login", "login")):
                with self.subTest(width=width, path=path):
                    with self.page(f"{key}-{width}", width=width, height=844 if width < 768 else 900) as page:
                        self.visit(page, path)
                        if key == "home":
                            expect(page.get_by_role("heading", name="Trending on Campus")).to_be_visible(timeout=15000)
                        elif key == "search":
                            expect(page.get_by_role("link", name="View details for Browser fixture notebook Alpha")).to_be_visible(timeout=15000)
                        else:
                            expect(page.get_by_role("heading", name="Sign in to ExOwn")).to_be_visible()
                        self.assert_no_overflow(page)
                        nav = page.get_by_role("navigation", name="Main mobile navigation")
                        if width < 1024:
                            expect(nav).to_be_visible()
                        else:
                            expect(nav).to_be_hidden()

    def test_02_mobile_post_dialog(self):
        with self.page("mobile-post-landscape", width=430, height=360) as page:
            self.visit(page, "/")
            trigger = page.get_by_role("button", name="Post something", exact=True)
            trigger.click()
            dialog = page.get_by_role("dialog", name="Post something")
            expect(dialog).to_be_visible()
            expect(dialog.get_by_role("link", name="Post a Request")).to_be_visible()
            dialog.get_by_role("link", name="Post a Request").scroll_into_view_if_needed()
            self.assertTrue(dialog.evaluate("el => el.scrollHeight > el.clientHeight"))
            page.keyboard.press("Escape")
            expect(dialog).to_be_hidden()
            expect(trigger).to_be_focused()
            trigger.click()
            dialog.get_by_role("link", name="Post an Item").click()
            expect(page).to_have_url(re.compile(r"/login\?redirect="))
            self.assertEqual(parse_qs(urlsplit(page.url).query).get("redirect"), ["/sell"])
            self.assert_no_overflow(page)

    def test_08_delayed_moment_does_not_block_posting(self):
        for width, height in ((320, 600), (390, 844), (768, 700)):
            with self.subTest(width=width, height=height):
                with self.page(f"moment-post-{width}", width=width, height=height) as page:
                    self.visit(page, "/")
                    moment = page.locator(".exown-moment-card")
                    expect(moment).to_be_visible(timeout=15000)
                    trigger = page.get_by_role("button", name="Post something", exact=True)
                    # Verify real pointer hit-testing while the delayed overlay is visible.
                    trigger.click(trial=True, timeout=3000)
                    expect(moment).to_be_visible()
                    trigger.click(timeout=3000)
                    dialog = page.get_by_role("dialog", name="Post something")
                    expect(dialog).to_be_visible()
                    page.keyboard.press("Escape")
                    expect(dialog).to_be_hidden()
                    expect(trigger).to_be_focused()

    def test_09_cinematic_home_interactions(self):
        for width in (320, 390, 768, 1440):
            with self.subTest(width=width):
                with self.page(f"cinematic-{width}", width=width) as page:
                    self.visit(page, "/")
                    hero = page.locator('section[aria-labelledby="moving-out-title"]')
                    expect(hero.get_by_role("heading", name=re.compile("Moving.*out", re.I))).to_be_visible()
                    art = hero.locator("img")
                    expect(art).to_be_visible()
                    art.evaluate("el => el.decode()")
                    self.assertGreater(art.evaluate("el => el.naturalWidth"), 0)
                    for label, query in (("Desk lamp", "desk%20lamp"), ("Tennis racket", "tennis%20racket"), ("Yoga mat", "yoga%20mat"), ("Money plant", "plant")):
                        spot = hero.get_by_role("button", name=label, exact=True)
                        spot.click()
                        dialog = page.get_by_role("dialog", name=label)
                        expect(dialog).to_be_visible()
                        expect(dialog.get_by_role("link", name="Explore listings")).to_have_attribute("href", re.compile("/search\\?q=" + query))
                        page.keyboard.press("Escape")
                        expect(dialog).to_be_hidden()
                        expect(spot).to_be_focused()
                    deals = page.locator('section[aria-labelledby="moving-deals-heading"]')
                    affordable = deals.get_by_role("link", name="View details for Browser fixture notebook Alpha")
                    expensive = deals.get_by_role("link", name="View details for Browser fixture clearance chair")
                    expect(affordable).to_be_visible()
                    expect(expensive).to_be_visible()
                    deals.get_by_role("button", name="Under ₹500").click()
                    expect(deals.get_by_role("button", name="Under ₹500")).to_have_attribute("aria-pressed", "true")
                    expect(deals.get_by_role("link", name="View all deals")).to_have_attribute("href", "/search?movingOut=true&maxPrice=499.99")
                    expect(affordable).to_be_visible()
                    expect(expensive).to_have_count(0)
                    deals.get_by_role("button", name="All", exact=True).click()
                    expect(expensive).to_be_visible()
                    slider = page.get_by_role("slider", name="Rotate textbook stack")
                    slider.focus()
                    original = int(slider.get_attribute("aria-valuenow"))
                    page.keyboard.press("ArrowRight")
                    expect(slider).to_have_attribute("aria-valuenow", str(original + 10))
                    slider.scroll_into_view_if_needed()
                    box = slider.bounding_box()
                    self.assertIsNotNone(box)
                    page.mouse.move(box["x"] + box["width"]/2, box["y"] + box["height"]/2)
                    page.mouse.down()
                    page.mouse.move(box["x"] + box["width"]/2 + 40, box["y"] + box["height"]/2, steps=5)
                    page.mouse.up()
                    self.assertNotEqual(int(slider.get_attribute("aria-valuenow")), original + 10)
                    self.assert_no_overflow(page)

    def test_10_interactive_object_studio(self):
        for width in (320, 390, 768, 1440):
            with self.subTest(width=width):
                with self.page(f"object-studio-{width}", width=width) as page:
                    self.visit(page, "/")
                    entry = page.get_by_role("button", name="Explore in 3D", exact=True)
                    expect(entry).to_be_visible()
                    entry.click()
                    dialog = page.get_by_role("dialog", name="Explore 3D objects")
                    expect(dialog).to_be_visible()
                    studio = dialog.locator("#object-studio")
                    expect(studio).to_be_visible()
                    stage = studio.get_by_role("group", name="Rotate 3D object")
                    expect(stage).to_have_attribute("data-object", "box")
                    expect(stage).to_have_attribute("data-active", "true")
                    studio.get_by_role("button", name="Close the box").click()
                    expect(stage).to_have_attribute("data-active", "false")
                    studio.get_by_role("button", name="Open the box").click()
                    expect(stage).to_have_attribute("data-active", "true")
                    studio.get_by_role("button", name="Laptop", exact=True).click()
                    expect(stage).to_have_attribute("data-object", "laptop")
                    studio.get_by_role("button", name="Close the laptop").click()
                    expect(stage).to_have_attribute("data-active", "false")
                    studio.get_by_role("button", name="Open the laptop").click()
                    expect(stage).to_have_attribute("data-active", "true")
                    studio.get_by_role("button", name="Desk lamp", exact=True).click()
                    expect(stage).to_have_attribute("data-object", "lamp")
                    studio.get_by_role("button", name="Switch lamp on").click()
                    expect(stage).to_have_attribute("data-active", "true")
                    studio.get_by_role("button", name="Switch lamp off").click()
                    expect(stage).to_have_attribute("data-active", "false")
                    stage.focus()
                    start_yaw = int(stage.get_attribute("data-yaw"))
                    page.keyboard.press("ArrowRight")
                    expect(stage).to_have_attribute("data-yaw", str(start_yaw + 12))
                    page.keyboard.press("ArrowUp")
                    expect(stage).to_have_attribute("data-pitch", "-24")
                    stage.scroll_into_view_if_needed()
                    bounds = stage.bounding_box()
                    self.assertIsNotNone(bounds)
                    stage.click(trial=True, position={"x": bounds["width"] / 2, "y": bounds["height"] / 2})
                    bounds = stage.bounding_box()
                    self.assertIsNotNone(bounds)
                    x = bounds["x"] + bounds["width"] / 2
                    y = bounds["y"] + bounds["height"] / 2
                    page.mouse.move(x, y)
                    page.mouse.down()
                    page.mouse.move(x + 35, y + 12, steps=6)
                    page.mouse.up()
                    expect(stage).not_to_have_attribute("data-yaw", str(start_yaw + 12))
                    studio.get_by_role("button", name="Zoom in").click()
                    expect(stage).to_have_attribute("data-zoom", "1.125")
                    studio.get_by_role("button", name="Reset object view").click()
                    expect(stage).to_have_attribute("data-yaw", "-28")
                    expect(stage).to_have_attribute("data-zoom", "1")
                    expect(studio.get_by_role("link", name="Browse related listings")).to_have_attribute("href", re.compile("/search\\?q=desk%20lamp"))
                    page.keyboard.press("Escape")
                    expect(dialog).to_be_hidden()
                    expect(entry).to_be_focused()
                    self.assert_no_overflow(page)

    def test_03_search_sort_and_empty_state(self):
        with self.page("search-sort", width=390) as page:
            self.visit(page, "/search?campus=lpu&q=notebook&page=invalid")
            alpha = page.get_by_role("link", name="View details for Browser fixture notebook Alpha")
            beta = page.get_by_role("link", name="View details for Browser fixture notebook Beta")
            expect(alpha).to_be_visible()
            expect(beta).to_be_visible()
            page.locator("#main-content").get_by_role("combobox", name="Sort listings").select_option("price_desc")
            expect(page).to_have_url(re.compile("sort=price_desc"))
            expect(beta).to_be_visible()
            ids = page.locator('#main-content a[aria-label^="View details for Browser fixture notebook"]').evaluate_all(
                "els => els.map(el => el.getAttribute('href'))"
            )
            self.assertEqual(ids, ["/product/browser-book-b", "/product/browser-book-a"])
            self.visit(page, "/search?campus=lpu&q=zzzxxyynotfound")
            expect(page.get_by_text("No matching listings found", exact=True)).to_be_visible()
            self.assert_no_overflow(page)

    def test_04_rental_quote_and_report_dialogs(self):
        for product, button, label in (
            ("browser-rental", "Rent Now", "Rental request"),
            ("browser-service", "Request Quote", "Request quote"),
            ("browser-book-a", "Report Listing", "Report listing"),
        ):
            with self.subTest(product=product):
                with self.page("dialog-" + product, width=320, height=600) as page:
                    self.visit(page, "/product/" + product)
                    trigger = page.get_by_role("button", name=button, exact=True).first
                    trigger.click()
                    dialog = page.get_by_role("dialog", name=label, exact=True)
                    expect(dialog).to_be_visible()
                    bounds = dialog.bounding_box()
                    self.assertIsNotNone(bounds)
                    self.assertGreaterEqual(bounds["x"], -1)
                    self.assertGreaterEqual(bounds["y"], -1)
                    self.assertLessEqual(bounds["x"] + bounds["width"], 321)
                    self.assertLessEqual(bounds["y"] + bounds["height"], 601)
                    for key in ("Tab", "Shift+Tab"):
                        for step in range(12):
                            page.keyboard.press(key)
                            focus = dialog.evaluate("""el => ({
                                inside: el.contains(document.activeElement) || el === document.activeElement,
                                tag: document.activeElement?.tagName,
                                label: document.activeElement?.getAttribute('aria-label')
                            })""")
                            self.assertTrue(focus["inside"], f"{key} step {step+1}: {focus}")
                    page.keyboard.press("Escape")
                    expect(dialog).to_be_hidden()
                    expect(trigger).to_be_focused()

    def test_05_guest_protected_routes(self):
        for path in ("/sell", "/admin", "/chat/browser-seller"):
            with self.subTest(path=path):
                with self.page("guest-" + path.strip("/").replace("/", "-")) as page:
                    page.goto(BASE + path, wait_until="domcontentloaded")
                    expect(page).to_have_url(re.compile(r"/login\?redirect="), timeout=15000)
                    expect(page.get_by_role("heading", name="Sign in to ExOwn")).to_be_visible()

    def test_06_public_sections(self):
        for path in ("/housing", "/roommates", "/campus-living", "/travel", "/travel/search", "/lpu-news", "/requests", "/compare", "/safety"):
            with self.subTest(path=path):
                with self.page("section-" + path.strip("/").replace("/", "-")) as page:
                    self.visit(page, path)
                    self.assert_no_overflow(page)

    def test_11_mobile_filter_preserves_rental_mode(self):
        with self.page("mobile-filter-mode", width=390) as page:
            self.visit(page, "/search?campus=lpu&listingType=RENT")
            main = page.locator("#main-content")
            toggle = main.get_by_role("button", name=re.compile("Filters", re.I)).first
            toggle.click()
            minimum = main.locator('input[name="minPrice"]')
            expect(minimum).to_be_visible()
            minimum.fill("1")
            main.get_by_role("button", name=re.compile("Apply.*Filters", re.I)).click()
            expect(page).to_have_url(re.compile("minPrice=1"))
            params = parse_qs(urlsplit(page.url).query)
            self.assertEqual(params.get("listingType"), ["RENT"])
            self.assertEqual(params.get("campus"), ["lpu"])
            self.assert_no_overflow(page)

    def test_12_full_site_visual_review(self):
        routes = ("/", "/search?campus=lpu", "/product/browser-book-a", "/product/browser-rental",
                  "/rent", "/housing", "/roommates", "/campus-living", "/travel", "/travel/search",
                  "/travel/train", "/lpu-news", "/requests", "/compare", "/login", "/about", "/faq",
                  "/safety", "/privacy", "/terms")
        gallery = ARTIFACTS / "ui-review"
        gallery.mkdir(exist_ok=True)
        for width, theme in ((390, "light"), (1440, "light"), (390, "dark"), (1440, "dark")):
            for path in routes:
                name = (path.strip("/") or "home").replace("/", "-").replace("?", "-").replace("=", "-")
                with self.subTest(width=width, theme=theme, path=path):
                    with self.page(f"review-{name}-{width}-{theme}", width=width, height=844 if width < 768 else 900) as page:
                        page.add_init_script(f"localStorage.setItem('theme', '{theme}')")
                        self.visit(page, path)
                        expect(page.locator("#main-content")).to_be_visible()
                        self.assert_no_overflow(page)
                        page.screenshot(path=str(gallery / f"{name}-{width}-{theme}.png"), animations="disabled")

    def test_13_section_specific_gpu_objects(self):
        routes = (("/search?category=mobiles-gadgets", "phone", "Turn screen off"),
                  ("/search?exchange=true", "exchange", "Swap parcels"),
                  ("/rent", "laptop", "Close the laptop"),
                  ("/housing", "room", "Switch room light off"),
                  ("/roommates", "roommates", "Switch room light off"),
                  ("/travel", "ticket", "Close ticket wallet"),
                  ("/lpu-news", "news", "Fold newspaper"),
                  ("/search?listingType=SERVICE", "toolkit", "Close toolkit"),
                  ("/login", "profile", "Reveal sample details"),
                  ("/requests", "request", "Close notebook"),
                  ("/compare", "compare", "Tilt the stand"),
                  ("/safety", "shield", "Hide check mark"))
        for path, object_id, action in routes:
            with self.subTest(path=path):
                with self.page("gpu-" + object_id, width=390, height=844) as page:
                    self.visit(page, path)
                    # Normal navigation has no WebGL viewer or 8K allocations.
                    expect(page.locator("#object-studio")).to_have_count(0)
                    trigger = page.get_by_role("button", name="Explore this section in 3D", exact=True)
                    trigger.click()
                    dialog = page.get_by_role("dialog", name="Explore this section in 3D")
                    expect(dialog).to_be_visible()
                    stage = dialog.get_by_role("group", name="Rotate 3D object")
                    expect(stage).to_have_attribute("data-object", object_id)
                    expect(stage.locator('[data-renderer="webgl"] canvas')).to_be_visible(timeout=30000)
                    before = stage.get_attribute("data-active")
                    dialog.get_by_role("button", name=action, exact=True).click()
                    expect(stage).to_have_attribute("data-active", "false" if before == "true" else "true")
                    dialog.get_by_role("button", name="Rotate right", exact=True).click()
                    expect(stage).to_have_attribute("data-yaw", "-8")
                    page.keyboard.press("Escape")
                    expect(dialog).to_be_hidden()
                    expect(trigger).to_be_focused()
                    expect(page.locator("#object-studio")).to_have_count(0)
                    self.assert_no_overflow(page)

    def test_14_native_8k_render(self):
        with self.page("native-8k", width=1440, height=900) as page:
            self.visit(page, "/housing")
            trigger = page.get_by_role("button", name="Explore housing objects in 3D", exact=True)
            trigger.click()
            dialog = page.get_by_role("dialog", name="Explore housing objects in 3D")
            expect(dialog).to_be_visible()
            expect(dialog.locator('[data-renderer="webgl"] canvas')).to_be_visible(timeout=30000)
            dialog.get_by_role("button", name="8K detail", exact=True).click()
            image = dialog.locator('img[data-resolution="7680 × 4320"]')
            expect(image).to_be_visible(timeout=120000)
            image.evaluate("el => el.decode()")
            self.assertEqual(image.evaluate("el => [el.naturalWidth, el.naturalHeight]"), [7680, 4320])
            page.screenshot(path=str(ARTIFACTS / "native-8k-preview.png"))
            dialog.get_by_role("button", name="Return to 3D", exact=True).click()
            expect(image).to_have_count(0)
            dialog.get_by_role("button", name="8K detail", exact=True).click()
            dialog.get_by_role("button", name="Cancel render", exact=True).click()
            expect(dialog.get_by_role("button", name="8K detail", exact=True)).to_be_enabled(timeout=30000)
            page.keyboard.press("Escape")
            expect(dialog).to_be_hidden()

    def test_07_anonymous_api_and_private_listing(self):
        with self.page("guest-api") as page:
            request = page.request
            response = request.get(BASE + "/api/products?q=notebook&page=invalid&pageSize=2")
            self.assertEqual(response.status, 200)
            data = response.json()
            self.assertTrue(data["success"])
            self.assertEqual(data["pagination"]["page"], 1)
            self.assertEqual({item["id"] for item in data["data"]}, {"browser-book-a", "browser-book-b"})
            self.assertEqual(request.get(BASE + "/api/products?listingType=INVALID").status, 400)
            self.assertEqual(request.get(BASE + "/api/products?minPrice=-1").status, 400)
            self.assertIn(request.post(BASE + "/api/products", data={}).status, (401, 403))
            self.assertIn(request.post(BASE + "/api/orders", data={}).status, (401, 403))
            self.assertEqual(request.get(BASE + "/api/orders").json()["data"], [])
            self.assertEqual(request.get(BASE + "/api/cron/expire-listings").status, 401)
            self.assertEqual(request.get(BASE + "/api/cron/expire-subscriptions").status, 401)
            response = page.goto(BASE + "/product/browser-draft", wait_until="domcontentloaded")
            self.assertIsNotNone(response)
            # Next.js streaming notFound can use HTTP 200 with noindex.
            self.assertTrue(response.status == 404 or page.locator('meta[name="robots"][content*="noindex"]').count() > 0)
            expect(page.get_by_text("Browser fixture unpublished", exact=True)).to_have_count(0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
