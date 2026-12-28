"""Repeatable public-browser performance baseline. Never connects to production."""
import json
import math
import os
import statistics
import time
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("EXOWN_BROWSER_BASE_URL")
if os.environ.get("EXOWN_BROWSER_TEST") != "1" or BASE != "http://127.0.0.1:3100":
    raise RuntimeError("Performance tests require the explicit local CI application.")

OUT = Path("test-artifacts")
OUT.mkdir(exist_ok=True)


def summarize(values):
    ordered = sorted(values)
    return {"samples": len(ordered), "median": round(statistics.median(ordered), 2),
            "p95_nearest_rank": round(ordered[math.ceil(len(ordered) * .95)-1], 2),
            "min": round(ordered[0], 2), "max": round(ordered[-1], 2)}


def local_only(route):
    if urlsplit(route.request.url).netloc == "127.0.0.1:3100":
        route.continue_()
    else:
        route.abort()


def heap_sample(cdp, cycle):
    cdp.send("HeapProfiler.collectGarbage")
    return {"cycle": cycle, **cdp.send("Runtime.getHeapUsage"),
            **cdp.send("Memory.getDOMCounters")}


def main():
    report = {"environment": "isolated CI, Chromium, no external services",
              "commit": os.getenv("GITHUB_SHA", "local"), "navigation": [],
              "api": {}, "repeated_dialog": {}, "errors": []}
    try:
        with sync_playwright() as runner:
            browser = runner.chromium.launch()
            report["chromium"] = browser.version
            routes = [
                ("/", "heading", "Trending on Campus"),
                ("/search?campus=lpu&q=notebook", "link", "View details for Browser fixture notebook Alpha"),
                ("/product/browser-book-a", None, None),
                ("/login", "heading", "Sign in to ExOwn"),
            ]
            for width in (390, 1440):
                for path, role, name in routes:
                    samples = []
                    # Fresh browser contexts approximate a cold browser cache;
                    # the application process/DB may be warm.
                    for _ in range(5):
                        with browser.new_context(viewport={"width": width, "height": 844 if width == 390 else 900},
                                                 service_workers="block", reduced_motion="reduce") as ctx:
                            ctx.route("**/*", local_only)
                            page = ctx.new_page()
                            requests = []
                            server_failures = []
                            page.on("request", lambda req: requests.append(req.resource_type)
                                    if req.url.startswith(BASE + "/") else None)
                            page.on("pageerror", lambda err: report["errors"].append(str(err)))
                            page.on("response", lambda res: server_failures.append(res.url)
                                    if res.url.startswith(BASE + "/") and res.status >= 500 else None)
                            start = time.perf_counter()
                            response = page.goto(BASE + path, wait_until="load", timeout=45000)
                            if not response or response.status >= 400:
                                raise RuntimeError("Navigation failed: " + path)
                            target = page.get_by_role(role, name=name) if role else page.get_by_text("Browser fixture notebook Alpha", exact=True).first
                            expect(target).to_be_visible(timeout=15000)
                            ready_ms = (time.perf_counter() - start) * 1000
                            timing = page.evaluate("""() => {
                              const n = performance.getEntriesByType('navigation')[0];
                              const resources = performance.getEntriesByType('resource').filter(r => r.name.startsWith(location.origin + '/'));
                              const fcp = performance.getEntriesByName('first-contentful-paint')[0];
                              return { ttfb_ms: n.responseStart - n.startTime,
                                dom_content_loaded_ms: n.domContentLoadedEventEnd,
                                load_ms: n.loadEventEnd,
                                fcp_ms: fcp ? fcp.startTime : null,
                                local_resource_transfer_bytes: resources.reduce((a,r)=>a+r.transferSize, n.transferSize) };
                            }""")
                            if server_failures:
                                raise RuntimeError("Server errors during navigation: " + str(server_failures))
                            samples.append({**timing, "ready_ms": ready_ms, "local_requests": len(requests),
                                            "fetch_xhr": sum(r in ("fetch", "xhr") for r in requests)})
                    metrics = {key: summarize([s[key] for s in samples if s[key] is not None])
                               for key in samples[0] if any(s[key] is not None for s in samples)}
                    report["navigation"].append({"path": path, "width": width, "metrics": metrics, "raw": samples})

            with browser.new_context(viewport={"width": 390, "height": 844},
                                     service_workers="block", reduced_motion="reduce") as ctx:
                ctx.route("**/*", local_only)
                api = []
                for _ in range(12):
                    start = time.perf_counter()
                    response = ctx.request.get(BASE + "/api/products?campus=lpu&q=notebook&pageSize=2")
                    if response.status != 200 or not response.json().get("success"):
                        raise RuntimeError("API benchmark failed: " + str(response.status))
                    api.append((time.perf_counter() - start) * 1000)
                report["api"] = {"path": "/api/products?campus=lpu&q=notebook&pageSize=2",
                                 "first_observed_ms": round(api[0], 2),
                                 "subsequent_ms": summarize(api[1:]), "raw_ms": api}
                page = ctx.new_page()
                page.on("pageerror", lambda err: report["errors"].append(str(err)))
                requests = []
                failures = []
                page.on("request", lambda req: requests.append(req.url) if req.url.startswith(BASE + "/") else None)
                page.on("response", lambda res: failures.append(res.url) if res.status >= 500 and res.url.startswith(BASE + "/") else None)
                page.goto(BASE + "/", wait_until="load")
                trigger = page.get_by_role("button", name="Post something", exact=True)
                dialog = page.get_by_role("dialog", name="Post something", exact=True)
                expect(trigger).to_be_visible()
                cdp = ctx.new_cdp_session(page)
                def cycle():
                    start = time.perf_counter()
                    trigger.click()
                    expect(dialog).to_be_visible()
                    page.keyboard.press("Escape")
                    expect(dialog).to_be_hidden()
                    return (time.perf_counter() - start) * 1000
                for _ in range(5):
                    cycle()
                checkpoints = [heap_sample(cdp, 0)]
                start_count = len(requests)
                times = []
                for i in range(1, 41):
                    times.append(cycle())
                    if i % 10 == 0:
                        checkpoints.append(heap_sample(cdp, i))
                report["repeated_dialog"] = {
                    "cycles": 40, "post_gc_samples": checkpoints,
                    "heap_delta_bytes": checkpoints[-1]["usedSize"] - checkpoints[0]["usedSize"],
                    "listener_delta": checkpoints[-1]["jsEventListeners"] - checkpoints[0]["jsEventListeners"],
                    "node_delta": checkpoints[-1]["nodes"] - checkpoints[0]["nodes"],
                    "first_10_ms": summarize(times[:10]), "last_10_ms": summarize(times[-10:]),
                    "local_requests_after_warmup": len(requests) - start_count,
                    "raw_cycle_ms": times,
                }
                if failures:
                    raise RuntimeError("Repeated dialog server failures: " + str(failures))
            browser.close()
            if report["errors"]:
                raise RuntimeError("Uncaught browser errors: " + str(report["errors"]))
    finally:
        (OUT / "browser-performance.json").write_text(json.dumps(report, indent=2))
        lines = ["# Browser performance baseline", "",
                 "Isolated CI only; not real-user metrics. Five navigation samples per route/width.",
                 "| Route | Width | Ready median ms | TTFB median ms | Requests median |",
                 "|---|---:|---:|---:|---:|"]
        for row in report["navigation"]:
            m = row["metrics"]
            lines.append(f"| {row['path']} | {row['width']} | {m['ready_ms']['median']} | {m['ttfb_ms']['median']} | {m['local_requests']['median']} |")
        if report["repeated_dialog"]:
            d = report["repeated_dialog"]
            lines += ["", f"40 dialog cycles: post-GC heap delta {d['heap_delta_bytes']} bytes; listener delta {d['listener_delta']}; local requests {d['local_requests_after_warmup']}."]
        summary = "\n".join(lines) + "\n"
        (OUT / "browser-performance.md").write_text(summary)
        if os.getenv("GITHUB_STEP_SUMMARY"):
            with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as stream:
                stream.write(summary)
        print(summary)


if __name__ == "__main__":
    main()
