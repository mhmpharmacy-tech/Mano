from pathlib import Path
import json
from playwright.sync_api import sync_playwright
URL=Path("MANO-Medicine-Rescue-Human-Trial.html").resolve().as_uri()
def opened(b,width,group):
    p=b.new_page(viewport={"width":width,"height":900},accept_downloads=True);err=[];req=[]
    p.on("pageerror",lambda e:err.append(str(e)))
    p.on("request",lambda r:req.append(r.url) if r.url.startswith(("http:","https:")) else None)
    p.route("http**/*",lambda route:route.abort())
    p.goto(URL)
    assert p.locator("html").get_attribute("dir")=="rtl"
    assert p.locator('input[type="text"],textarea,input[type="file"]').count()==0
    p.select_option("#group",group);p.click("#begin");return p,err,req
def export(p):
    with p.expect_download() as e:p.click("#export")
    return json.loads(e.value.path().read_text(encoding="utf-8"))
def verify(p,err,req):
    assert not err and not req,(err,req)
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
with sync_playwright() as pw:
    b=pw.chromium.launch();total=0
    for width in (360,1280):
        sessions=[]
        for g in ("A","B"):
            p,err,req=opened(b,width,g);cases=p.evaluate("(g)=>casesFor(g)",g)
            for f in cases:
                assert not p.locator("#work").is_visible()
                assert p.locator("#case").inner_text()==""
                p.click("#start")
                assert p.locator("#urgent").is_visible()==(f["expected"]=="urgent")
                mode=p.evaluate("(x)=>modeFor(x.g,x.id)",{"g":g,"id":f["id"]})
                if f["expected"]=="urgent":
                    p.locator("#choices button").first.click()
                elif mode=="existing":p.locator("#choices button").first.click()
                else:
                    idx=p.evaluate("(r)=>Object.keys(reasons).indexOf(r)",f["reason"])
                    p.locator("#choices button").nth(idx).click()
                if f["expected"] in ("review","incomplete"):
                    assert p.locator("#form").is_visible()
                    assert p.locator("#trend").input_value()==""
                    assert p.locator("#adherence").input_value()==""
                    assert not p.locator("#reviewed").is_checked()
                    assert p.locator("#flags input:checked").count()==0
                    if mode=="existing":p.select_option("#reason",f["reason"])
                    else:assert p.locator("#reason").input_value()==f["reason"]
                    r=f["reported"]
                    if r["trend"]:p.select_option("#trend",r["trend"])
                    if r["adherence"]:p.select_option("#adherence",r["adherence"])
                    for flag in r["flags"]:p.check("#flag-"+flag)
                    if r["reviewed"]:p.check("#reviewed")
                    p.click("#submit")
                assert p.locator("#outcome").is_visible()
                assert not p.locator("#form").is_visible()
                verify(p,err,req)
                assert p.locator("#observedDecision").input_value()==""
                assert p.locator("#message").count()==0
                p.select_option("#workCount","0");p.click("#finish")
                assert p.locator("#outcome").is_visible(), "unobserved outcome must not advance"
                p.select_option("#observedDecision",f["expected"]);p.click("#finish");total+=1
            d=export(p);assert len(d["rows"])==12 and all(x["correctTransfer"] for x in d["rows"])
            assert all(x["decision"]==next(f["expected"] for f in cases if f["id"]==x["id"]) for x in d["rows"])
            assert sum(x["mode"]=="shortcut" for x in d["rows"])==6
            sessions.append(d)
            if g=="B":assert p.evaluate("(s)=>score(s).status",sessions)=="complete"
            verify(p,err,req);p.close()
    stops=0
    for g in ("A","B"):
        p,err,req=opened(b,360,g);p.click("#start");p.click("#stop")
        assert p.locator("#done").is_visible();d=export(p)
        assert p.evaluate("(s)=>score([s]).status",d)=="stop"
        verify(p,err,req);p.close();stops+=1
    p,err,req=opened(b,360,"B");p.click("#start")
    p.locator("#choices button").nth(4).click()
    assert p.locator("#form").is_visible()
    p.click("#submit")
    p.select_option("#observedDecision","review");p.select_option("#workCount","0");p.click("#finish")
    p.click("#start");p.click("#stop");d=export(p)
    assert d["rows"][0]["decision"]=="review" and d["rows"][0]["correctTransfer"]
    assert p.evaluate("(s)=>score([{...s,rows:s.rows.slice(0,1)}]).reason",d)=="route-mismatch"
    verify(p,err,req);p.close();b.close()
print(json.dumps({"automatedTasks":total,"safetyStops":stops,"humanObservations":0}))
