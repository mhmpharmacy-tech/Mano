"""V18 bounded private product photo acquisition; no runtime import or approval."""
import hashlib, importlib.util, json, re, sys, time
from pathlib import Path
from urllib.parse import urlsplit
from collections import defaultdict
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
def load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod
d = load("discovery", "discover-catalog-image-links.py")
a = load("acquisition", "acquire-discovered-catalog-batch0.py")
HOSTS = {"pillix.ir", "daroomaroo.com", "www.darooha.com"}
d.HOSTS.update(HOSTS)
a.HOSTS.update(HOSTS)

def need(ok, msg):
    if not ok: raise ValueError(msg)
def norm(s):
    return re.sub(r"\s+", "", str(s)).casefold()
def exact_page(url):
    if not d.valid_url(url): return False
    p = urlsplit(url)
    return p.hostname in HOSTS and bool(re.fullmatch(
        r"/medicine/med-[a-z0-9]+/?|/product/[^/]+/?|/brands/[^/]+/?", p.path))
def choices(group, partition, catalog):
    keys = partition["memberKeys"]
    pairs = [(r["productKey"], r["url"]) for r in group["additionalSourceCandidates"]
             if r["productKey"] in keys]
    pairs.extend((k, u) for k in keys for u in catalog[k].get("sources", []))
    pairs = list(dict.fromkeys((k,u) for k,u in pairs if exact_page(u)))
    pairs.sort(key=lambda t: urlsplit(t[1]).hostname == "pillix.ir")
    return pairs[:3]
def partitions(doc, catalog):
    seen = set()
    jobs = []
    need(len(doc["rows"]) == 10, "group count")
    for g in doc["rows"]:
        need(g["representativeOnly"] is True and g["exactPackMappingAllowed"] is False, "mapping boundary")
        need(all(g[f] is False for f in ("clinicalApproved","labelVerified","runtimeImported")), "approval boundary")
        first = catalog[g["canonicalKey"]]["reportedIdentity"]
        for p in g["packPartitions"]:
            for k in p["memberKeys"]:
                need(k in catalog and k not in seen and re.fullmatch(r"family:[a-z0-9_-]+",k), "invalid or duplicate member")
                seen.add(k)
                identity = catalog[k]["reportedIdentity"]
                need(all(norm(identity[f]) == norm(first[f]) for f in ("active","form","strength")), "group mismatch")
                need(norm(identity["strength"]) == norm(g["strength"]), "strength mismatch")
                need(norm(identity["pack"]) == norm(str(p["volumeMl"])+" میلی‌لیتر"), "pack mismatch")
            jobs.append((g,p))
    need(len(seen)==57 and len(jobs)==16, "scope mismatch")
    return jobs
def run(out):
    doc=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261207-v18-medicine-pack-gates.json").read_text(encoding="utf-8"))
    catalog={r["key"]:r for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    jobs=partitions(doc,catalog)
    need(ROOT not in out.parents and out != ROOT, "external output required")
    (out/"originals").mkdir(parents=True,exist_ok=False)
    Image.MAX_IMAGE_PIXELS=20_000_000
    rows=[]
    for group,part in jobs:
        r=dict(canonicalKey=group["canonicalKey"],volumeMl=part["volumeMl"],status="not_acquired",attempts=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
        for key,page in choices(group,part,catalog):
            host=urlsplit(page).hostname
            try:
                parsed=d.parse(page,d.fetch(page))
                attempt=dict(productKey=key,page=page,pageTitle=parsed["pageTitle"],candidateCount=len(parsed["candidates"]),errors=[])
                r["attempts"].append(attempt)
                for c in parsed["candidates"][:3]:
                    url=c["url"]
                    if urlsplit(url).hostname != host or a.SKIP.search(urlsplit(url).path) or re.search(r"(?:^|/)(?:opengraph-image|twitter-image|og-image|social-preview)(?:[./_-]|$)", urlsplit(url).path, re.I):
                        attempt["errors"].append(dict(url=url,reason="host or non-product path rejected"))
                        continue
                    try:
                        raw,fmt,w,h,final=a.acquire(url,host)
                        digest=hashlib.sha256(raw).hexdigest()
                        need(digest not in {"c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00", "90366ab60cc5494989a82bb1ddeac97c264e806058739e7b97469044d50156fa"}, "known non-product image")
                        need(not re.search(r"(?:^|/)(?:opengraph-image|twitter-image|og-image|social-preview)(?:[./_-]|$)", urlsplit(final).path, re.I), "generic redirect image")
                        name="originals/"+key.replace(":","--")+"."+a.FORMATS[fmt]
                        (out/name).write_bytes(raw)
                        r.update(status="candidate_unreviewed",productKey=key,page=page,sourceImageUrl=url,finalUrl=final,file=name,sha256=digest,width=w,height=h,bytes=len(raw))
                        break
                    except (OSError,ValueError,Image.DecompressionBombError) as e:
                        attempt["errors"].append(dict(url=url,reason=str(e)[:180]))
                    finally: time.sleep(1)
            except (OSError,ValueError,LookupError) as e:
                r["attempts"].append(dict(productKey=key,page=page,reason=str(e)[:180]))
            if r["status"]!="not_acquired": break
            time.sleep(1)
        rows.append(r)
    hashes=defaultdict(list)
    for r in rows:
        if "sha256" in r: hashes[r["sha256"]].append(r["productKey"])
    for r in rows:
        if "sha256" in r and len(hashes[r["sha256"]])>1:
            r["status"]="duplicate_needs_identity_review"
            r["sameImageAs"]=[k for k in hashes[r["sha256"]] if k!=r["productKey"]]
    result=dict(schemaVersion=1,mode="unverified_originals_only",attemptedPartitions=len(rows),originalFilesAcquired=sum("file" in r for r in rows),uniqueOriginalDigests=len(hashes),approvedPhotos=0,rows=rows)
    (out/"acquisition-report.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="rows"}))
if __name__=="__main__":
    run(Path(sys.argv[1]).resolve())
