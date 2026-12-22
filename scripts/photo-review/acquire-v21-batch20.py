"""V21: batch of exactly twenty missing image units; private acquisition only."""
import hashlib, importlib.util, json, re, sys, time
from pathlib import Path
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit, unquote
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
def load(name,file):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
HOSTS={"daroomaroo.com","iroxcare.com","witalife.com","darunex.com","sabads.com","api.sabads.com","daroohome.com","mer30daru.com","www.davacenter.com","www.highshop.ir","www.nestle.ir","payadaroo.com","www.daroosazi.com","www.ramin24.com","shafacenter.com"}
REJECT=re.compile(r"logo|icon|banner|placeholder|opengraph|og-image|social-preview|avatar|sprite|molecule|no[-_]?image",re.I)
BLOCKED={"c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00","90366ab60cc5494989a82bb1ddeac97c264e806058739e7b97469044d50156fa"}
def valid(url):
    p=urlsplit(url)
    return p.scheme=="https" and p.hostname in HOSTS and p.port in (None,443) and not p.username and not p.password
def bound(page,url):
    if not valid(page) or not valid(url):return False
    h=urlsplit(page).hostname;t=urlsplit(url).hostname
    return (h==t or (h=="sabads.com" and t=="api.sabads.com")) and not REJECT.search(unquote(urlsplit(url).path))
def run(out):
    doc=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261207-v21-batch20.json").read_text(encoding="utf-8"))
    catalog={r["key"]:r for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    rows=doc["rows"]
    if len(rows)!=20 or len({r["productKey"] for r in rows})!=20:raise ValueError("20 distinct units required")
    if ROOT==out or ROOT in out.parents:raise ValueError("external output required")
    (out/"originals").mkdir(parents=True,exist_ok=False)
    d=load("discovery","discover-catalog-image-links.py");a=load("acquisition","acquire-discovered-catalog-batch0.py")
    d.HOSTS.update(HOSTS);a.HOSTS.update(HOSTS)
    Image.MAX_IMAGE_PIXELS=20_000_000
    def worker(item):
        key=item["productKey"]
        if key not in catalog or not re.fullmatch(r"(?:base|family):[a-z0-9_-]+",key):raise ValueError("invalid catalog key")
        if any(item.get(k) is not False for k in ("photoApproved","labelVerified","clinicalApproved","runtimeImported")):raise ValueError("unexpected approval")
        r=dict(productKey=key,name=item["name"],status="not_acquired",attempts=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
        for page in [item["page"]]+item.get("otherPages",[]):
            if not valid(page) or re.search(r"/product-category/|/category/|/c/|/drugs/",urlsplit(page).path):continue
            attempt=dict(page=page,errors=[]);r["attempts"].append(attempt)
            try:
                if page==item["page"] and item.get("directImage"):
                    choices=[dict(url=item["directImage"],sourceKind="explicit_product_reference")]
                else:
                    parsed=d.parse(page,d.fetch(page));attempt["pageTitle"]=parsed["pageTitle"]
                    choices=parsed["candidates"]
                attempt["candidateCount"]=len(choices)
                for c in choices[:3]:
                    url=c["url"]
                    if not bound(page,url):continue
                    try:
                        raw,fmt,w,h,final=a.acquire(url,urlsplit(page).hostname)
                        digest=hashlib.sha256(raw).hexdigest()
                        if not bound(page,final) or digest in BLOCKED:raise ValueError("generic or unbound source")
                        file="originals/"+key.replace(":","--")+"."+a.FORMATS[fmt]
                        (out/file).write_bytes(raw)
                        r.update(status="candidate_unreviewed",sourcePage=page,sourceImageUrl=url,sourceKind=c["sourceKind"],finalUrl=final,file=file,sha256=digest,width=w,height=h,bytes=len(raw))
                        break
                    except (OSError,ValueError,Image.DecompressionBombError) as e:
                        attempt["errors"].append(dict(url=url,error=str(e)[:200]))
                    time.sleep(1)
            except (OSError,ValueError,LookupError) as e:attempt["errors"].append(dict(error=str(e)[:200]))
            if "file" in r:break
            time.sleep(1)
        return r
    with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(worker,rows))
    counts=Counter(r["sha256"] for r in results if "sha256" in r)
    for r in results:
        if counts.get(r.get("sha256"),0)>1:r["status"]="duplicate_needs_identity_review"
    report=dict(mode="private_unverified_candidates",attemptedUnits=20,originalFilesAcquired=sum("file" in r for r in results),uniqueOriginalDigests=len(counts),approvedPhotos=0,rows=results)
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":run(Path(sys.argv[1]).resolve())
