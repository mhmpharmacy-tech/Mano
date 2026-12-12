"""Recover public source candidates for the 27 held V13 groups. Review only."""
import hashlib, importlib.util, io, json, re, sys, time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
from urllib.request import Request, build_opener
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
def load(name, file):
    s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
d=load("discovery","discover-catalog-image-links.py")
a=load("acquisition","acquire-discovered-catalog-batch0.py")
HOSTS={"www.davacenter.com","shafacenter.com","darunex.com","dayonixpharma.com","asamdaroo.com","digionlinepharmacy.com","www.medicib.com","baladdaroo.com","kimiakalarazi.com","abidipharma.com","sabads.com","hakimanteb.com","fefolfamily.com","www.ramin24.com","daroomaroo.com","www.nestle.ir","artabiotic.com","pillix.ir","khayyampharmacy.com","daroosanj.com","hivaj.com","payadaroo.com","nidomarket.com","rotbe1.ir","bsk.ir"}
HOSTS.update({"drugkade.com","begoosib.com","api.sabads.com"})
d.HOSTS.update(HOSTS)
BLOCKED=set()
FLAGS=dict.fromkeys(("photoApproved","labelVerified","clinicalApproved","runtimeImported","productionDisplayAllowed"),False)
EXT={"JPEG":"jpg","PNG":"png","WEBP":"webp"}
SKIP=re.compile(r"watermark|generated[-_]|placeholder|no[-_]?image|logo|banner|sprite|avatar|favicon|site-icon|molecule|(?:^|/)spec[0-9]",re.I)
MAX_BYTES=8*1024*1024
Image.MAX_IMAGE_PIXELS=20_000_000
def need(ok,msg):
    if not ok: raise ValueError(msg)
def host(url):return urlsplit(url).hostname
def validate(url,expected):
    need(d.valid_url(url) and host(url) in ({expected,"api.sabads.com"} if expected=="sabads.com" else {expected}) and expected in HOSTS,"URL outside exact HTTPS host")
    need(not SKIP.search(unquote(urlsplit(url).path)),"known non-product or generated path")
    need((expected,unquote(urlsplit(url).path)) not in a.REJECTED_SOURCE_PATHS,"known misleading source")
    return d.request_url(url)
class Gallery(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=True);self.images=[]
    def handle_starttag(self,tag,attrs):
        p=dict(attrs)
        if tag=="img":
            cls=p.get("class","").lower()
            if "wp-post-image" in cls or "woocommerce-product-gallery" in cls:
                for k in ("data-large_image","data-src","src"):
                    if p.get(k):self.images.append(p[k])
        if tag=="a" and "woocommerce-product-gallery" in p.get("class","").lower() and p.get("href"):self.images.append(p["href"])
def fetch_candidates(page):
    h=host(page);validate(page,h)
    if re.search(r"\.(?:jpg|jpeg|png|webp)$",urlsplit(page).path,re.I):return [page]
    html=d.fetch(page)
    g=Gallery();g.feed(html)
    parsed=d.parse(page,html)
    candidates=[c["url"] for c in parsed["candidates"]]+[urljoin(page,x) for x in g.images]
    out=[]
    for url in candidates:
        try: normalized=validate(url,h)
        except (ValueError,TypeError):continue
        if normalized not in out:out.append(normalized)
    return out[:5]
def get(url,h):
    with build_opener(d.NoRedirect()).open(Request(validate(url,h),headers={"User-Agent":"MANO review-only product reference","Accept":"image/jpeg,image/png,image/webp"}),timeout=12) as res:
        need(res.headers.get_content_type() in ("image/jpeg","image/png","image/webp","application/octet-stream"),"not image")
        raw=res.read(MAX_BYTES+1)
    need(32<len(raw)<=MAX_BYTES,"image byte size")
    with Image.open(io.BytesIO(raw),formats=list(EXT)) as im:
        w,h=im.size
        need(min(w,h)>=250 and max(w,h)<=4096 and w*h<=20_000_000 and getattr(im,"n_frames",1)==1,"dimensions/animation")
        im.load()
        pix=hashlib.sha256(f"{w}x{h}:".encode()+im.convert("RGBA").tobytes()).hexdigest()
        return raw,EXT[im.format],w,h,pix
def worker(item):
    result={**item,**FLAGS,"status":"not_acquired","attempts":[]}
    if not item["urls"]:result["status"]="requires_exact_evidence";return result,None
    for page in item["urls"]:
        try:urls=fetch_candidates(page)
        except (OSError,ValueError,LookupError) as e:
            result["attempts"].append({"page":page,"error":type(e).__name__,"detail":str(e)[:160]});continue
        if not urls:result["attempts"].append({"page":page,"error":"no_candidate"})
        for url in urls:
            try:
                raw,ext,w,h,pix=get(url,host(page))
                digest=hashlib.sha256(raw).hexdigest()
                need(digest not in BLOCKED,"prior held/rejected binary; seek alternate")
                result.update(status="candidate_unreviewed",sourcePage=page,sourceImage=url,sha256=digest,pixelSha256=pix,width=w,height=h,file=f"originals/{digest}.{ext}")
                return result,raw
            except (OSError,ValueError,Image.DecompressionBombError) as e:
                result["attempts"].append({"url":url,"error":type(e).__name__,"detail":str(e)[:160]})
            finally:time.sleep(.4)
    return result,None
def run(out):
    need(out!=ROOT and ROOT not in out.parents,"external review output required")
    plan=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261212-v14-held27-recovery-plan.json").read_text())
    rows=plan["rows"]
    BLOCKED.update(plan["priorCandidateHashes"])
    need(len(rows)==len({r["productKey"] for r in rows})==27 and all(plan[k] is False for k in FLAGS),"27 unique groups and closed gates required")
    catalog={r["key"] for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text())["items"]}
    excluded=set(json.loads((ROOT/"src/data/clinical-rules/owner-catalog-scope-v71.json").read_text())["excludedKeys"])
    need(all(r["productKey"] in catalog and r["productKey"] not in excluded for r in rows),"catalog/exclusion scope")
    out.mkdir(parents=True,exist_ok=False);(out/"originals").mkdir()
    seen={};results=[]
    with ThreadPoolExecutor(max_workers=5) as pool:
        for row,raw in pool.map(worker,rows):
            if raw is not None:
                p=row["pixelSha256"]
                if p in seen:
                    row["status"]="shared_evidence_requires_exact_member_review"
                    row["samePixelsAs"]=seen[p]["productKey"]
                    row["file"]=seen[p]["file"]
                    row["storedSha256"]=seen[p]["sha256"]
                else:
                    (out/row["file"]).write_bytes(raw);seen[p]=row
            results.append(row)
    report=dict(mode="public_source_candidates_unreviewed",attemptedGroups=27,uniqueFiles=len(seen),counts=dict(Counter(r["status"] for r in results)),rows=results,**FLAGS)
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":run(Path(sys.argv[1]).resolve())
