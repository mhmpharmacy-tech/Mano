"""Targeted exact-product page discovery and static source acquisition. No approval or public runtime import."""
import hashlib, importlib.util, json, re, sys, time
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit, quote
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
def load(name,path):
    s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(path))
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
discovery=load("discovery","discover-catalog-image-links.py")
acquisition=load("acquisition","acquire-discovered-catalog-batch0.py")
HOSTS={"rotbe1.ir","ebneyamin.ir","www.davacenter.com","daroomaroo.com","dkstatics-public.digikala.com"}
discovery.HOSTS.update(HOSTS);acquisition.HOSTS.update(HOSTS)
def need(ok,msg):
    if not ok:raise ValueError(msg)
def select_candidates(item,candidates):
    direct=item.get("directImage")
    if direct:
        # An explicit product-bound source must never fall back to a page-wide icon.
        return [{"url":direct}]
    return [c for c in candidates if not acquisition.SKIP.search(urlsplit(c["url"]).path)]

def run(out):
    doc=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261207-v12-remaining-nutrition-retry.json").read_text())
    catalog={r["key"] for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    rows=doc["rows"];need(len(rows)==len({r["productKey"] for r in rows})==2,"unexpected scope")
    out.mkdir(parents=True,exist_ok=False);(out/"originals").mkdir()
    Image.MAX_IMAGE_PIXELS=20_000_000
    results=[]
    for item in rows:
        k=item["productKey"]
        need(k in catalog and re.fullmatch(r"(?:base|family):[a-z0-9_-]+",k),"unknown catalog key")
        need(all(item.get(f) is False for f in ("photoApproved","labelVerified","clinicalApproved")),"invalid approval")
        need(type(item.get("bytesAcquired")) is bool,"invalid acquisition status")
        r=dict(productKey=k,scope=item["scope"],identityCheck=item["identityCheck"],status="not_acquired",attempts=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
        for page in item["pages"]:
            page=quote(page,safe=":/?&=%#")
            host=urlsplit(page).hostname
            need(host in HOSTS and "/product-category/" not in page,"not an exact source")
            try:
                parsed=({"pageTitle":"Direct product image from reviewed official page","candidates":[]} if item.get("directImage") else discovery.parse(page,discovery.fetch(page)))
                parsed["candidates"]=select_candidates(item,parsed["candidates"])
                attempt=dict(page=page,pageTitle=parsed["pageTitle"],candidates=parsed["candidates"],errors=[])
                r["attempts"].append(attempt)
                for c in parsed["candidates"][:3]:
                    url=c["url"]
                    image_host=urlsplit(url).hostname
                    explicit_cdn=(k=="family:nan-comfort" and host=="rotbe1.ir" and item.get("directImage")==url and url=="https://dkstatics-public.digikala.com/digikala-products/bffd77564164e88c472157c25920fd57780cdc1f_1673720449.jpg?x-oss-process=image/resize,m_lfit,h_800,w_800/format,webp/quality,q_90" and image_host=="dkstatics-public.digikala.com")
                    if image_host!=host and not explicit_cdn:
                        attempt["errors"].append(dict(url=url,reason="cross-host image not allowlisted"))
                        continue
                    try:
                        raw,fmt,w,h,final=acquisition.acquire(url,image_host if explicit_cdn else host)
                        need(hashlib.sha256(raw).hexdigest()!="c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00","known non-product site icon")
                        name="originals/"+k.replace(":","--")+"."+acquisition.FORMATS[fmt]
                        (out/name).write_bytes(raw)
                        r.update(status="candidate_unreviewed",page=page,sourceImageUrl=url,finalUrl=final,file=name,sha256=hashlib.sha256(raw).hexdigest(),width=w,height=h,format=fmt,bytes=len(raw))
                        break
                    except (OSError,ValueError,Image.DecompressionBombError) as e:
                        attempt["errors"].append(dict(url=url,errorType=type(e).__name__,reason=str(e)[:180]))
                    finally:time.sleep(1)
            except (OSError,ValueError,LookupError) as e:
                r["attempts"].append(dict(page=page,errorType=type(e).__name__,reason=str(e)[:180]))
            if r["status"]!="not_acquired":break
            time.sleep(1)
        results.append(r)
    hashes=defaultdict(list)
    for r in results:
        if "sha256" in r:hashes[r["sha256"]].append(r["productKey"])
    for r in results:
        if "sha256" in r and len(hashes[r["sha256"]])>1:
            r["status"]="duplicate_needs_identity_review";r["sameImageAs"]=[k for k in hashes[r["sha256"]] if k!=r["productKey"]]
    n=sum("file" in r for r in results)
    summary=dict(schemaVersion=1,mode="unverified_originals_only",attemptedUnits=len(results),originalFilesAcquired=n,failed=len(results)-n,uniqueOriginalDigests=len(hashes),approvedPhotos=0,rows=results)
    (out/"acquisition-report.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in summary.items() if k!="rows"},indent=2))
if __name__=="__main__":
    out=Path(sys.argv[1]).resolve();need(ROOT not in out.parents and out!=ROOT,"external output required");run(out)
