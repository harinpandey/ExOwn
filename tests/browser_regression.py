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
            dialog.get_by_role("link", name="Post a listing").click()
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
                    hero = page.locator('section[aria-labelledby="campus-hero-title"]')
                    expect(hero.get_by_role("heading", name=re.compile("Buy, sell.*pass on", re.I))).to_be_visible()
                    art = hero.locator("img")
                    expect(art).to_be_visible()
                    art.evaluate("el => el.decode()")
                    self.assertEqual(art.evaluate("el => [el.naturalWidth, el.naturalHeight]"), [1869, 842])
                    expect(page.get_by_role("navigation", name="ExOwn services")).to_be_visible()
                    expect(hero.get_by_role("link", name="Explore listings")).to_have_attribute("href", "/search")
                    for label, query in (("Desk lamp", "desk%20lamp"), ("Laptop", "laptop"), ("Plant", "plant"), ("Clothing", "clothing"), ("Headphones", "headphones")):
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
                    expect(page.locator("#object-studio")).to_have_count(0)
                    expect(page.get_by_role("button", name="Explore in 3D", exact=True)).to_have_count(0)
                    self.assert_no_overflow(page)

    def test_10_dark_theme_is_permanent(self):
        for width in (320, 390, 1440):
            with self.subTest(width=width):
                with self.page(f"dark-only-{width}", width=width, color_scheme="light") as page:
                    page.add_init_script("localStorage.setItem('theme', 'light')")
                    self.visit(page, "/")
                    expect(page.locator("html")).to_have_class(re.compile(r"\bdark\b"))
                    self.assertEqual(page.locator("html").evaluate("el => getComputedStyle(el).colorScheme"), "dark")
                    expect(page.get_by_role("button", name=re.compile("Switch to (light|dark) mode"))).to_have_count(0)
                    expect(page.get_by_role("button", name="Explore this section in 3D")).to_have_count(0)
                    self.visit(page, "/search?campus=lpu")
                    expect(page.locator("html")).to_have_class(re.compile(r"\bdark\b"))
                    page.reload(wait_until="domcontentloaded")
                    expect(page.locator("html")).to_have_class(re.compile(r"\bdark\b"))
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
        for width, theme in ((390, "dark"), (1440, "dark")):
            for path in routes:
                name = (path.strip("/") or "home").replace("/", "-").replace("?", "-").replace("=", "-")
                with self.subTest(width=width, theme=theme, path=path):
                    with self.page(f"review-{name}-{width}-{theme}", width=width, height=844 if width < 768 else 900) as page:
                        page.add_init_script("localStorage.setItem('theme', 'light')")
                        self.visit(page, path)
                        expect(page.locator("#main-content")).to_be_visible()
                        expect(page.locator("html")).to_have_class(re.compile(r"\bdark\b"))
                        expect(page.locator("#object-studio")).to_have_count(0)
                        self.assert_no_overflow(page)
                        page.screenshot(path=str(gallery / f"{name}-{width}-{theme}.png"), animations="disabled")

    def test_13_minimal_service_pages(self):
        routes = (("/housing", "housing"), ("/roommates", "roommates"),
                  ("/rent", "rentals"), ("/travel", "tickets"), ("/lpu-news", "news"))
        for path, kind in routes:
            for width in (390, 1440):
                with self.subTest(path=path, width=width):
                    with self.page("service-" + kind, width=width, height=844) as page:
                        self.visit(page, path)
                        artwork = page.locator(f'[data-service-artwork="{kind}"]').first
                        expect(artwork).to_have_count(1)
                        expect(page.locator("canvas")).to_have_count(0)
                        expect(page.locator("[data-inline-object]")).to_have_count(0)
                        self.assert_no_overflow(page)

    def test_14_brand_and_favicon(self):
        for width in (320, 1440):
            with self.page("brand-" + str(width), width=width) as page:
                self.visit(page, "/")
                brand = page.locator("header .exown-brand-logo").first
                expect(brand).to_be_visible()
                expect(brand).to_have_text("ExOwn")
                mark = brand.locator("img")
                mark.evaluate("el => el.decode()")
                self.assertEqual(mark.evaluate("el => [el.naturalWidth,el.naturalHeight]"), [64,64])
                expect(page.locator('link[rel="icon"][href="/exown-icon.png"]')).to_have_count(1)
                self.assert_no_overflow(page)

    def test_15_ticket_directory_live_filters(self):
        with self.page("ticket-directory", width=390) as page:
            self.visit(page, "/travel")
            expect(page.get_by_role("heading", name="Browser fixture concert pass")).to_be_visible()
            expect(page.get_by_role("heading", name="Browser fixture cab seat")).to_be_visible()
            expect(page.get_by_text("Browser fixture pending ticket", exact=True)).to_have_count(0)
            expect(page.locator('img[src*="private-proof"]')).to_have_count(0)
            page.get_by_role("navigation", name="Ticket categories").get_by_role("link", name="Events", exact=True).click()
            expect(page.get_by_role("heading", name="Browser fixture concert pass")).to_be_visible()
            expect(page.get_by_role("heading", name="Browser fixture cab seat")).to_have_count(0)
            self.visit(page, "/travel/search?type=travel&location=Ludhiana")
            expect(page.get_by_role("heading", name="Browser fixture cab seat")).to_be_visible()
            expect(page.get_by_role("heading", name="Browser fixture concert pass")).to_have_count(0)
            expect(page.get_by_role("link", name="Contact seller")).to_have_attribute("href", "/chat/browser-seller")
            self.visit(page, "/travel/search?type=events&period=week")
            expect(page.get_by_role("heading", name="Browser fixture concert pass")).to_be_visible()
            self.assert_no_overflow(page)

    def test_16_editorial_news_filters(self):
        with self.page("editorial-news", width=390) as page:
            self.visit(page, "/lpu-news")
            expect(page.get_by_text("Browser fixture campus notice", exact=True)).to_be_visible()
            expect(page.get_by_text("Browser fixture campus event", exact=True)).to_be_visible()
            expect(page.get_by_text("Browser fixture unpublished news", exact=True)).to_have_count(0)
            page.get_by_role("navigation", name="Filter news").get_by_role("link", name="Events", exact=True).click()
            expect(page.get_by_text("Browser fixture campus event", exact=True)).to_be_visible()
            expect(page.get_by_text("Browser fixture campus notice", exact=True)).to_have_count(0)
            page.locator('form[action="/lpu-news"] input[name="q"]').fill("no-match-123")
            page.locator('form[action="/lpu-news"] button[type="submit"]').click()
            expect(page.get_by_role("heading", name="No matching stories")).to_be_visible()
            self.assert_no_overflow(page)

    def test_17_sponsorship_placement_and_controls(self):
        with self.page("sponsored-placement", width=390) as page:
            self.visit(page, "/")
            expect(page.locator('[data-ad-placement="HOMEPAGE"]')).to_be_visible()
            self.visit(page, "/search?campus=lpu")
            expect(page.locator('[data-ad-placement="SEARCH"]')).to_be_visible()
            for path in ("/travel", "/lpu-news", "/housing", "/rent", "/roommates"):
                self.visit(page, path)
                ad = page.locator('[data-ad-placement="CATEGORY"]')
                expect(ad).to_have_count(1)
                expect(ad).to_be_visible()
                expect(ad.get_by_text("Sponsored", exact=True)).to_be_visible()
                original = ad.get_by_role("heading").inner_text()
                ad.get_by_role("button", name="Next sponsored offer").click()
                expect(ad.get_by_role("heading")).not_to_have_text(original)
                expect(ad.get_by_role("link")).to_have_attribute("rel", "sponsored noopener noreferrer")
                expect(ad.get_by_text("Browser fixture browser-ad-disabled", exact=True)).to_have_count(0)
                self.assert_no_overflow(page)
            self.visit(page, "/login")
            expect(page.locator("[data-ad-placement]")).to_have_count(0)
            self.assertEqual(page.request.get(BASE + "/api/ads?placement=INVALID").json()["ads"], [])

    def test_18_living_database_and_sponsor_entry(self):
        with self.page("living-db", width=390) as page:
            self.visit(page, "/housing")
            expect(page.get_by_text("Browser fixture campus room", exact=True)).to_be_visible(timeout=15000)
            expect(page.get_by_role("link", name="List a room or PG")).to_have_count(1)
            self.visit(page, "/roommates")
            expect(page.get_by_text("Browser fixture roommate bio", exact=True)).to_be_visible(timeout=15000)
            expect(page.get_by_role("link", name="My roommate profile")).to_have_count(1)
            self.visit(page, "/requests")
            expect(page.get_by_text("Browser fixture student request", exact=True)).to_be_visible(timeout=15000)
            expect(page.get_by_role("button", name="Post a Request", exact=True)).to_have_count(1)
            self.visit(page, "/advertise")
            expect(page.get_by_role("heading", name="Advertise on ExOwn")).to_be_visible()
            expect(page.get_by_text("₹149", exact=True)).to_be_visible()
            expect(page.locator("[data-ad-placement]")).to_have_count(0)
            self.assert_no_overflow(page)

    def test_19_no_redundant_marketplace_section(self):
        for width in (390, 1440):
            with self.page("compact-search-" + str(width), width=width) as page:
                self.visit(page, "/search?q=notebook")
                nav = page.get_by_role("navigation", name="ExOwn services")
                expect(nav.get_by_role("link", name="Marketplace", exact=True)).to_have_count(0)
                for name in ("Rent", "Exchange", "Housing & PGs", "Roommates", "Tickets", "News"):
                    expect(nav.get_by_role("link", name=name, exact=True)).to_have_count(1)
                expect(page.get_by_role("heading", name="Search results", exact=True)).to_be_visible()
                expect(page.get_by_text("Explore the marketplace", exact=True)).to_have_count(0)
                expect(page.locator('a[href="/product/browser-book-a"]').first).to_be_visible()
                self.assert_no_overflow(page)

    def test_20_news_college_scope_and_guest_permissions(self):
        with self.page("news-campus-scope", width=390) as page:
            self.visit(page, "/lpu-news")
            expect(page.get_by_role("heading", name="News", exact=True)).to_be_visible()
            expect(page.get_by_role("link", name="List news", exact=True)).to_have_count(0)
            expect(page.get_by_text("Browser fixture CU notice", exact=True)).to_have_count(0)
            page.get_by_role("button", name="Select campus", exact=True).click()
            page.get_by_role("group", name="Choose your campus").get_by_role("button", name="Chandigarh University", exact=True).click()
            expect(page.get_by_text("Browser fixture CU notice", exact=True)).to_be_visible(timeout=15000)
            expect(page.get_by_text("Browser fixture campus notice", exact=True)).to_have_count(0)
            page.get_by_role("button", name="Select campus", exact=True).click()
            page.get_by_role("group", name="Choose your campus").get_by_role("button", name="LPU Campus", exact=True).click()
            expect(page.get_by_text("Browser fixture campus notice", exact=True)).to_be_visible(timeout=15000)
            expect(page.get_by_text("Browser fixture CU notice", exact=True)).to_have_count(0)
            self.visit(page, "/admin/lpu-news")
            expect(page).to_have_url(re.compile(r"/login"))
            self.assert_no_overflow(page)

    def test_21_signup_and_legal_navigation(self):
        for width in (320, 390, 1440):
            with self.page("signup-" + str(width), width=width) as page:
                self.visit(page, "/signup?redirect=%2Fsell")
                expect(page.get_by_role("heading", name="Create your ExOwn account")).to_be_visible()
                expect(page.get_by_role("button", name="Create account", exact=True)).to_be_disabled()
                expect(page.get_by_label("I confirm that I am 18 years or older.")).not_to_be_checked()
                expect(page.locator("#terms-consent-checkbox")).not_to_be_checked()
                expect(page.locator("#password-sign-in")).to_have_attribute("minlength", "12")
                page.get_by_role("button", name="Show password").click()
                expect(page.locator("#password-sign-in")).to_have_attribute("type", "text")
                page.get_by_role("button", name="Hide password").click()
                expect(page.locator("#password-sign-in")).to_have_attribute("type", "password")
                expect(page.locator('a[href="/terms"]').first).to_be_visible()
                expect(page.locator('a[href="/privacy"]').first).to_be_visible()
                self.assert_no_overflow(page)
                for path,title in (("/terms","Terms & Conditions"),("/privacy","Privacy Policy"),("/refunds","Payments & refunds"),("/cookies","Cookies & browser storage"),("/support","Support & grievances")):
                    self.visit(page,path)
                    expect(page.get_by_role("heading",name=title,exact=True)).to_be_visible()
                    self.assert_no_overflow(page)

    def test_22_approved_student_exchange_login_artwork(self):
        for width in (390, 1024, 1440):
            with self.page("student-exchange-login-" + str(width), width=width) as page:
                self.visit(page, "/login")
                art = page.locator('img[src="/cinematic/student-exchange-login-premium.webp"]')
                expect(art).to_have_count(1)
                if width > 900:
                    expect(art).to_be_visible()
                    art.evaluate("el => el.decode()")
                    self.assertEqual(art.evaluate("el => [el.naturalWidth, el.naturalHeight]"), [1434, 1097])
                    expect(page.locator('aside a[aria-label="ExOwn home"] img[src="/exown-icon.png"]')).to_be_visible()
                else:
                    expect(art).to_be_hidden()
                expect(page.get_by_role("heading", name="Sign in to ExOwn", exact=True)).to_be_visible()
                expect(page.get_by_role("button", name="Sign in with email", exact=True)).to_be_disabled()
                expect(page.locator("#terms-consent-checkbox")).not_to_be_checked()
                expect(page.locator("#email-sign-in")).to_be_visible()
                self.assert_no_overflow(page)

    def test_23_compact_mobile_header_and_ticket_controls(self):
        for width in (320, 390, 486, 1440):
            with self.page("campus-menu-" + str(width), width=width, height=844) as page:
                self.visit(page, "/travel")
                trigger = page.get_by_role("button", name="Select campus", exact=True)
                trigger.click()
                choices = page.get_by_role("group", name="Choose your campus")
                expect(choices).to_be_visible()
                expect(choices.get_by_role("button", name="LPU Campus")).to_be_focused()
                expect(choices.get_by_role("button", name="LPU Campus")).to_have_attribute("aria-pressed", "true")
                self.assertEqual(choices.get_by_role("button", name="LPU Campus").evaluate("el => getComputedStyle(el).backgroundColor"), "rgb(243, 177, 161)")
                page.keyboard.press("ArrowDown")
                expect(choices.get_by_role("button", name="Delhi University")).to_be_focused()
                page.keyboard.press("Escape")
                expect(choices).to_have_count(0)
                expect(trigger).to_be_focused()
                trigger.click()
                choices.get_by_role("button", name="Delhi University").click()
                expect(trigger).to_have_text("Delhi University")
                expect(choices).to_have_count(0)
                page.reload()
                expect(trigger).to_have_text("Delhi University")
                expect(page.locator("header").get_by_role("button", name="Open notifications")).to_have_count(0)
                if width < 1024:
                    expect(page.locator("header").get_by_role("link", name="Sign in", exact=True)).to_be_hidden()
                    expect(page.get_by_role("navigation", name="Main mobile navigation").get_by_role("link", name="Sign in")).to_be_visible()
                expect(page.get_by_role("heading", name="Tickets", exact=True)).to_be_visible()
                expect(page.get_by_role("link", name="List a ticket", exact=True)).to_have_count(1)
                expect(page.get_by_label("Sort tickets")).to_be_hidden()
                page.get_by_text("Date & sort", exact=True).click()
                expect(page.get_by_label("Sort tickets")).to_be_visible()
                self.assert_no_overflow(page)

    def test_24_no_duplicate_discovery_and_filter_actions(self):
        for width in (390, 1440):
            with self.page("deduplicated-" + str(width), width=width) as page:
                self.visit(page, "/")
                expect(page.get_by_role("region", name="Campus discovery")).to_have_count(0)
                categories = page.get_by_role("navigation", name="Product categories")
                expect(categories.get_by_role("link", name="For You", exact=True)).to_have_count(0)
                expect(categories.get_by_role("link", name="Services", exact=True)).to_be_visible()
                expect(page.get_by_role("link", name="List an item", exact=True)).to_have_count(0)
                expect(page.get_by_role("link", name="Explore Verified", exact=True)).to_have_count(0)
                expect(page.get_by_role("link", name="All Rentals", exact=True)).to_have_count(0)
                expect(page.get_by_role("link", name="All news", exact=True)).to_have_count(0)
                footer = page.locator("footer")
                for path in ("/housing", "/roommates", "/rent", "/travel", "/lpu-news", "/search?exchange=true"):
                    expect(footer.locator('a[href="' + path + '"]')).to_have_count(0)
                for path in ("/terms", "/privacy", "/support", "/advertise", "/requests", "/safety"):
                    expect(footer.locator('a[href="' + path + '"]')).to_have_count(1)
                self.assert_no_overflow(page)
                self.visit(page, "/housing")
                expect(page.get_by_role("button", name="Reset filters", exact=True)).to_have_count(1)
                expect(page.get_by_role("button", name="Clear Locality")).to_have_count(0)
                expect(page.get_by_role("button", name="Clear All Filters")).to_have_count(0)
                self.visit(page, "/roommates")
                expect(page.get_by_role("button", name="Reset Filters", exact=True)).to_have_count(1)
                self.visit(page, "/requests")
                page.locator('input[placeholder*="Search"]').first.fill("no-match-duplicate-123")
                expect(page.get_by_role("heading", name="No matching requests")).to_be_visible()
                expect(page.get_by_role("button", name="Clear filters", exact=True)).to_have_count(1)
                page.get_by_role("button", name="Clear filters", exact=True).click()
                expect(page.get_by_text("Browser fixture student request", exact=True)).to_be_visible()
                self.visit(page, "/lpu-news?q=no-match-duplicate-123")
                expect(page.get_by_role("link", name="See all news", exact=True)).to_have_count(0)
                expect(page.get_by_role("link", name="Clear", exact=True)).to_have_count(1)

    def test_07_anonymous_api_and_private_listing(self):
        with self.page("guest-api") as page:
            request = page.request
            response = request.get(BASE + "/api/products?campus=lpu&q=notebook&page=invalid&pageSize=2")
            self.assertEqual(response.status, 200)
            data = response.json()
            self.assertTrue(data["success"])
            self.assertEqual(data["pagination"]["page"], 1)
            self.assertEqual({item["id"] for item in data["data"]}, {"browser-book-a", "browser-book-b"})
            self.assertEqual(request.get(BASE + "/api/products?campus=lpu&listingType=INVALID").status, 400)
            self.assertEqual(request.get(BASE + "/api/products?campus=lpu&minPrice=-1").status, 400)
            self.assertEqual(request.get(BASE + "/api/products").status, 400)
            self.assertEqual(request.get(BASE + "/api/v1/listings?campus=unknown").status, 400)
            for campus, expected in (("lpu", {"browser-book-a", "browser-book-b"}), ("cu", {"browser-cu-book"}), ("lpu", {"browser-book-a", "browser-book-b"})):
                scoped = request.get(BASE + "/api/v1/listings?campus=" + campus + "&q=notebook")
                self.assertEqual(scoped.status, 200)
                self.assertEqual({item["id"] for item in scoped.json()["data"]}, expected)
            detail = request.get(BASE + "/api/v1/listings/browser-book-a?campus=lpu")
            self.assertEqual(detail.status, 200)
            listing = detail.json()["data"]
            self.assertEqual(listing["id"], "browser-book-a")
            self.assertNotIn("pickupLocation", listing)
            self.assertNotIn("phone", listing["seller"])
            self.assertNotIn("email", listing["seller"])
            self.assertEqual(request.get(BASE + "/api/v1/listings/browser-book-a?campus=cu").status, 404)
            self.assertEqual(request.get(BASE + "/api/v1/listings/browser-draft?campus=lpu").status, 404)
            self.assertEqual(request.get(BASE + "/api/v1/listings/browser-book-a").status, 400)
            me = request.get(BASE + "/api/v1/me")
            self.assertEqual(me.status, 401)
            self.assertIn("no-store", me.headers.get("cache-control", ""))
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


    def test_25_pwa_installation_assets(self):
        with self.page("pwa-install") as page:
            self.visit(page, "/install")
            expect(page.get_by_role("heading", name="Install ExOwn", exact=True)).to_be_visible()
            expect(page.locator('link[rel="manifest"]').first).to_have_attribute("href", "/manifest.webmanifest")
            manifest = page.request.get(BASE + "/manifest.webmanifest")
            self.assertEqual(manifest.status, 200)
            data = manifest.json()
            self.assertEqual(data["display"], "standalone")
            self.assertEqual(data["start_url"], "/")
            self.assertEqual(data["scope"], "/")
            for size in (180, 192, 512):
                response = page.request.get(BASE + "/app-icons/" + str(size))
                self.assertEqual(response.status, 200)
                image = response.body()
                self.assertEqual(image[:8], b"\x89PNG\r\n\x1a\n")
                self.assertEqual(int.from_bytes(image[16:20], "big"), size)
                self.assertEqual(int.from_bytes(image[20:24], "big"), size)
            self.assertEqual(page.request.get(BASE + "/app-icons/999").status, 404)
            self.assertEqual(page.request.get(BASE + "/exown-sw.js").status, 200)
            self.assertIn("You're offline", page.request.get(BASE + "/exown-offline.html").text())
            self.assert_no_overflow(page)


if __name__ == "__main__":
    unittest.main(verbosity=2)
