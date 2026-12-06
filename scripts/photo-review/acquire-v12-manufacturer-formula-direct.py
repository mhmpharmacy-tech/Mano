"""Exact manufacturer image URLs only; no HTML fetch, logo fallback or approval."""
import hashlib, importlib.util, json, sys
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("acquisition",Path(__file__).with_name("acquire-discovered-catalog-batch0.py"))
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
HOST="www.nestle.ir"
a.HOSTS.add(HOST)
def need(ok,msg):
    if not ok: raise ValueError(msg)
def run(out):
    doc=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261207-v12-manufacturer-formula-direct.json").read_text(encoding="utf-8"))
    keys={p["key"] for p in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    rows=doc["rows"];need(len(rows)==len({r["productKey"] for r in rows})==3,"scope")
    need(ROOT not in out.parents and out!=ROOT,"external output only")
    (out/"originals").mkdir(parents=True,exist_ok=False)
    results=[]
    for r in rows:
        k=r["productKey"];url=r["directImage"]
        need(k in keys and k.startswith("family:"),"unknown product")
        need(urlsplit(url).hostname==urlsplit(r["page"]).hostname==HOST,"unexpected host")
        need(all(r.get(f) is False for f in ("photoApproved","labelVerified","clinicalApproved","runtimeImported")),"approval boundary")
        row=dict(r,status="not_acquired",attempts=[])
        try:
            raw,fmt,w,h,final=a.acquire(url,HOST)
            digest=hashlib.sha256(raw).hexdigest()
            need(digest!="c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00","known icon")
            name="originals/"+k.replace(":","--")+"."+a.FORMATS[fmt]
            (out/name).write_bytes(raw)
            row.update(status="candidate_unreviewed",bytesAcquired=True,sha256=digest,file=name,width=w,height=h,format=fmt,bytes=len(raw),finalUrl=final,sourceImageUrl=url)
        except (OSError,ValueError,Image.DecompressionBombError) as e:
            row["attempts"].append({"url":url,"error":str(e)[:200],"httpStatus":getattr(e,"code",None)})
        results.append(row)
    hashes=[r["sha256"] for r in results if "sha256" in r]
    need(len(set(hashes))==len(hashes),"different product keys returned identical images")
    report=dict(schemaVersion=1,mode="unverified_originals_only",attemptedUnits=len(results),originalFilesAcquired=len(hashes),approvedPhotos=0,rows=results)
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print({k:v for k,v in report.items() if k!="rows"})
if __name__=="__main__":run(Path(sys.argv[1]).resolve())
