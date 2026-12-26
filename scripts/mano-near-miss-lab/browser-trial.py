"""Automated UI regression only; never a human observation."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

HTML = Path("MANO-Near-Miss-Human-Trial.html").resolve().as_uri()
FIELDS = ["disposition", "category", "stage", "barrier", "action"]

def open_trial(browser, width, group):
    page = browser.new_page(viewport={"width": width, "height": 900}, accept_downloads=True)
    errors, requests = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("request", lambda req: requests.append(req.url) if req.url.startswith(("https:", "http:")) else None)
    page.route("http**/*", lambda route: route.abort())
    page.goto(HTML)
    assert page.locator("html").get_attribute("dir") == "rtl"
    assert page.locator('input[type="text"],textarea,input[type="file"]').count() == 0
    assert page.locator("#paperFields p").count() == 5
    page.emulate_media(media="print")
    assert page.locator("#paperPrint").is_visible()
    assert not page.locator("#setup").is_visible()
    page.emulate_media(media="screen")
    page.select_option("#group", group)
    page.click("#begin")
    return page, errors, requests

def export(page):
    with page.expect_download() as event:
        page.click("#export")
    return json.loads(event.value.path().read_text(encoding="utf-8"))

def verify(page, errors, requests):
    assert not errors, errors
    assert not requests, requests
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

with sync_playwright() as p:
    browser = p.chromium.launch()
    complete = 0
    for width in (360, 1280):
        sessions = []
        for group in ("A", "B"):
            page, errors, requests = open_trial(browser, width, group)
            cases = page.evaluate("fixtures")
            batches_ = page.evaluate("batches")
            tasks = (cases if group == "A" else list(reversed(cases))) + (batches_ if group == "A" else list(reversed(batches_)))
            for case in tasks:
                assert not page.locator("#live").is_visible()
                assert page.locator("#scenario").inner_text() == ""
                assert page.locator("#title").inner_text().split(" — ")[0].endswith(case["id"])
                paper = page.evaluate("(x) => x.id.startsWith('S') ? summaryMode(x.group,x.id)==='paper' : modeFor(x.group,x.id)==='paper'", {"id": case["id"], "group": group})
                page.click("#start")
                assert page.locator("#scenario").inner_text()
                if paper:
                    assert not page.locator("#form").is_visible()
                    page.click("#paperDone")
                    frozen = page.locator("#timer").inner_text()
                    page.wait_for_timeout(250)
                    assert page.locator("#timer").inner_text() == frozen
                assert page.locator("#form").is_visible()
                page.click("#finish")
                assert page.locator("#error").inner_text()
                if "key" in case:
                    for field, answer in zip(FIELDS, case["key"]):
                        page.select_option("#field-" + field, answer)
                    assert page.locator("#details").is_visible() == (case["key"][0] == "near")
                else:
                    assert page.locator("#pattern li").count() == 6
                    assert page.locator("#pattern p").count() == (0 if paper else 1)
                    page.select_option("#field-category", case["category"])
                    page.select_option("#field-action", case["action"])
                verify(page, errors, requests)
                page.click("#finish")
                complete += 1
            assert page.locator("#done").is_visible()
            data = export(page)
            assert set(data) == {"participant", "group", "rows", "summaries"}
            assert len(data["rows"]) == 12 and len(data["summaries"]) == 2
            assert len({row["id"] for row in data["rows"]}) == 12
            assert sum(row["mode"] == "paper" for row in data["rows"]) == 6
            assert all(row["seconds"] > 0 and not row["unsafe"] for row in data["rows"] + data["summaries"])
            sessions.append(data)
            verify(page, errors, requests)
            if group == "B":
                result = page.evaluate("(sessions) => score(sessions)", sessions)
                assert result["status"] == "complete"
                assert result["metrics"]["digital"]["correct"] == 12
                assert result["metrics"]["paper"]["correct"] == 12
                assert result["metrics"]["digital"]["summaryCorrect"] == 2
            page.close()
    stops = 0
    for group in ("A", "B"):
        page, errors, requests = open_trial(browser, 360, group)
        page.click("#start")
        page.check("#unsafe")
        assert page.locator("#done").is_visible()
        assert not page.locator("#task").is_visible()
        data = export(page)
        assert len(data["rows"]) == 1 and data["rows"][0]["unsafe"]
        assert page.evaluate("(data) => score([data]).status", data) == "stop"
        verify(page, errors, requests)
        stops += 1
        page.close()
    browser.close()
print(json.dumps({"automatedTasks": complete, "safetyStops": stops, "humanObservations": 0}))
