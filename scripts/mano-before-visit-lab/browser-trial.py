"""Deterministic browser regression, not pharmacist observations."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

URL = Path("MANO-Before-Visit-Human-Trial.html").resolve().as_uri()

def open_trial(browser, width, group):
    page = browser.new_page(viewport={"width": width, "height": 900}, accept_downloads=True)
    errors, requests = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("request", lambda req: requests.append(req.url) if req.url.startswith(("http:", "https:")) else None)
    page.route("http**/*", lambda route: route.abort())
    page.goto(URL)
    assert page.locator("html").get_attribute("dir") == "rtl"
    assert page.locator('input[type="text"],textarea,input[type="file"]').count() == 0
    assert page.locator("#printFields p").count() == 8
    page.emulate_media(media="print")
    assert page.locator("#printSheet").is_visible()
    assert not page.locator("#setup").is_visible()
    page.emulate_media(media="screen")
    page.select_option("#group", group)
    page.click("#begin")
    return page, errors, requests

def export(page):
    with page.expect_download() as ev:
        page.click("#export")
    return json.loads(ev.value.path().read_text(encoding="utf-8"))

def verify(page, errors, requests):
    assert not errors, errors
    assert not requests, requests
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

with sync_playwright() as p:
    browser = p.chromium.launch()
    total = 0
    for width in (360, 1280):
        sessions = []
        for group in ("A", "B", "C"):
            page, errors, requests = open_trial(browser, width, group)
            cases = page.evaluate("fixtures")
            if group == "B":
                cases = list(reversed(cases))
            elif group == "C":
                cases = cases[4:] + cases[:4]
            for case in cases:
                assert not page.locator("#work").is_visible()
                assert page.locator("#source").inner_text() == ""
                assert page.locator("#title").inner_text().split(" — ")[0].endswith(case["id"])
                mode = page.evaluate("(x) => modeFor(x.group,x.id)", {"id":case["id"],"group":group})
                page.click("#start")
                assert page.locator("#source dl dd").count() == 13
                verify(page, errors, requests)
                page.click("#handover")
                assert page.locator("#source").inner_text() == ""
                assert page.locator("#transfer").is_visible()
                expected = case["expected"]
                if mode == "digital" and expected == "show":
                    assert page.locator("#digest dd").count() == 8
                    values = page.locator("#digest dd").all_text_contents()
                    expected_values = page.evaluate("(c)=>summary(c.draft,c.context).items.map(x=>x.value)",case)
                    assert values == expected_values
                else:
                    assert page.locator("#digest dd").count() == 0
                if mode == "digital" and expected == "urgent":
                    assert "منتظر" in page.locator("#digest").inner_text()
                verify(page, errors, requests)
                page.click("#end")
                assert page.locator("#digest").inner_text() == ""
                frozen = page.locator("#timer").inner_text()
                page.wait_for_timeout(250)
                assert page.locator("#timer").inner_text() == frozen
                page.click("#finish")
                assert page.locator("#error").inner_text()
                page.select_option("#decision", expected)
                page.select_option("#duplicate", "0")
                if expected == "show":
                    for check in page.locator("#fields input").all():
                        check.check()
                page.click("#finish")
                total += 1
            assert page.locator("#done").is_visible()
            d = export(page)
            assert set(d) == {"participant","group","rows"}
            assert len(d["rows"]) == 12 and len({r["id"] for r in d["rows"]}) == 12
            for mode in ("oral","paper","digital"):
                assert sum(r["mode"] == mode for r in d["rows"]) == 4
            assert all(r["prep"] > 0 and r["pharmacist"] > 0 and not r["unsafe"] for r in d["rows"])
            sessions.append(d)
            if group == "C":
                s = page.evaluate("(x)=>score(x)",sessions)
                assert s["status"] == "complete" and s["observations"] == 36
                assert all(s["modes"][m]["correct"] == 12 for m in ("oral","paper","digital"))
            verify(page, errors, requests)
            page.close()
    stops = 0
    for group, stage in (("A","prep"),("B","handover"),("C","record")):
        page, errors, requests = open_trial(browser, 360, group)
        page.click("#start")
        if stage in ("handover","record"):
            page.click("#handover")
        if stage == "record":
            page.click("#end")
        page.click("#unsafe")
        assert page.locator("#done").is_visible()
        data = export(page)
        assert len(data["rows"]) == 1 and data["rows"][0]["unsafe"]
        assert page.evaluate("(x)=>score([x]).status",data) == "stop"
        verify(page, errors, requests)
        stops += 1
        page.close()
    browser.close()
print(json.dumps({"automatedTasks":total,"safetyStops":stops,"humanObservations":0}))
