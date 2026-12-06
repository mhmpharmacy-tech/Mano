"""Acquire the 114 previously unattempted image units from consolidated discovery.
Preserve files only as unapproved source evidence, with cross-archive duplicate detection.
"""
import argparse, hashlib, importlib.util, io, json, re, time
from collections import defaultdict, Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
REPORT_DIR=ROOT/"docs/review/catalog-photo-discovery"
spec=importlib.util.spec_from_file_location("batch0",Path(__file__).with_name("acquire-discovered-catalog-batch0.py"))
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
d.HOSTS.update({"khayyampharmacy.com","lifepulsepharma.com","www.highshop.ir","dkstatics-public.digikala.com"})
PREVIOUS=[
 (15982013319,"a1ed9ecfd913fb5004247d5ec9804b091b77a2d266276bbb1feb3d6055aa990e",70),
 (15982955094,"11e654c9d23d24befa3e92a7defa886d447327ad9327c8bdb8e17a26b8567",45),
]
def read(path):return json.loads(path.read_text(encoding="utf-8"))
def require(ok,msg):
    if not ok:raise ValueError(msg)
def key(r):return json.dumps(r["group"],ensure_ascii=False,separators=(",",":"))
def previous_hashes(folder):
    hashes=defaultdict(set)
    for aid,digest,n in PREVIOUS:
        path=folder/(str(aid)+".zip")
        require(path.stat().st_size<=100_000_000 and hashlib.sha256(path.read_bytes()).hexdigest()==digest,"previous archive digest mismatch")
        with ZipFile(path) as z:
            names=[name for name in z.namelist() if name.endswith("acquisition-report.json")]
            require(len(names)==1 and z.getinfo(names[0]).file_size<=2_000_000,"previous report missing")
            report=json.loads(z.read(names[0]))
            require(report["originalFilesAcquired"]==n,"previous acquisition count mismatch")
            count=0
            for r in report["rows"]:
                sha=r.get("originalSha256") if aid==15982013319 else r.get("sha256")
                if sha:
                    require(re.fullmatch(r"[a-f0-9]{64}",sha) and isinstance(r["productKey"],str),"invalid previous source entry")
                    hashes[sha].add(r["productKey"]);count+=1
            require(count==n,"previous hash count mismatch")
    require(len(hashes)==115,"previous originals not unique")
    return hashes

def run(folder,output,offset,limit):
    previous=previous_hashes(folder)
    old=read(REPORT_DIR/"20261206-batch0.json")
    merged=read(REPORT_DIR/"20261206-consolidated-discovery.json")
    require(merged["mode"]=="consolidated_unverified_source_metadata_only" and merged["unitsWithCandidateLinks"]==163 and merged["newUnitsBeyondFirst49"]==114,"unexpected source report")
    seen={key(r) for r in old["rows"] if r["candidates"]}
    require(len(seen)==49,"first acquisition scope changed")
    units=[u for u in merged["units"] if u["candidates"] and key(u) not in seen]
    require(len(units)==114 and len({key(u) for u in units})==114,"new acquisition denominator mismatch")
    items={r["key"]:r for r in read(ROOT/"src/data/clinical-rules/unified-product-review.json")["items"]}
    units=units[offset:offset+limit]
    output.mkdir(parents=True,exist_ok=False)
    (output/"originals").mkdir()
    Image.MAX_IMAGE_PIXELS=20_000_000
    hosts=defaultdict(list)
    for u in units:
        c=u["candidates"][0]
        hosts[urlsplit(c["page"]).hostname].append(u)
    def worker(batch):
        out=[]
        for u in batch:
            first=u["candidates"][0]
            entry=dict(productKey=first["productKey"],group=u["group"],page=first["page"],status="not_acquired",attempts=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
            for c in u["candidates"][:3]:
                pid=c["productKey"];url=c["url"];page=c["page"]
                try:
                    require(pid in items and page in items[pid]["sources"] and re.fullmatch(r"(?:family|base):[a-z0-9][a-z0-9_-]*",pid),"source identity mismatch")
                    require(all(c.get(k) is False for k in ("photoApproved","labelVerified","clinicalApproved","bytesAcquired")),"unauthorized source approval")
                    host=urlsplit(page).hostname
                    # One explicitly identified cross-host source. No arbitrary redirect.
                    if pid=="base:freshmorning-lipoferrous" and host=="nariix.com" and urlsplit(url).hostname=="dkstatics-public.digikala.com":
                        host="dkstatics-public.digikala.com"
                    raw,fmt,w,h,final=d.acquire(url,host)
                    name="originals/"+pid.replace(":","--")+"."+d.FORMATS[fmt]
                    require(not (output/name).exists(),"duplicate file path")
                    (output/name).write_bytes(raw)
                    entry.update(productKey=pid,page=page,status="candidate_unreviewed",sourceImageUrl=url,finalUrl=final,file=name,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),width=w,height=h,format=fmt)
                    break
                except (OSError,ValueError,Image.DecompressionBombError) as e:
                    entry["attempts"].append(dict(url=url,errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:200]))
                finally:time.sleep(1.0)
            out.append(entry)
        return out
    with ThreadPoolExecutor(max_workers=4) as pool:
        rows=[r for batch in pool.map(worker,hosts.values()) for r in batch]
    hashes=defaultdict(set)
    for r in rows:
        if "sha256" in r:hashes[r["sha256"]].add(r["productKey"])
    for r in rows:
        if "sha256" in r:
            same=(hashes[r["sha256"]]|previous.get(r["sha256"],set()))-{r["productKey"]}
            if same:r.update(status="duplicate_needs_identity_review",sameImageAs=sorted(same))
    counts=Counter(r["status"] for r in rows)
    result=dict(schemaVersion=1,mode="unverified_originals_only",offset=offset,attemptedUnits=len(rows),originalFilesAcquired=sum("sha256" in r for r in rows),uniqueUnreviewedCandidates=counts["candidate_unreviewed"],duplicateNeedsReview=counts["duplicate_needs_identity_review"],failed=counts["not_acquired"],approvedPhotos=0,rows=rows)
    (output/"acquisition-report.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="rows"},indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("previous",type=Path);p.add_argument("output",type=Path);p.add_argument("--offset",type=int,required=True);p.add_argument("--limit",type=int,default=60);a=p.parse_args()
    require(a.output.resolve()!=ROOT and ROOT not in a.output.resolve().parents and a.offset in (0,60) and 1<=a.limit<=60,"unsafe acquisition scope")
    run(a.previous,a.output,a.offset,a.limit)
