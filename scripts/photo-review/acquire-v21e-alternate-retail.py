"""New source recovery only. No approval or runtime import."""
import hashlib, importlib.util, json, sys
from pathlib import Path
from urllib.parse import urlsplit
from collections import Counter
ROOT=Path(__file__).resolve().parents[2]
ROWS=json.loads("[{\"key\":\"base:bebelac-comfort\",\"page\":\"https://nariix.com/خرید/مکمل-کمک-درمانی-کودک/pid_47637350/شیرخشک- کامفورت-ببلاک-400-گرم/\",\"expected\":\"Bebelac Comfort 400g Iranian retail listing; reject Arabic-only foreign pack or other formula.\"},{\"key\":\"family:bebelac-ha-400\",\"page\":\"https://nariix.com/خرید/مکمل-کمک-درمانی-کودک/pid_46342647/شیر-خشک-اچ-آ-1-میلوپا-ببلاک-400-گرم/\",\"expected\":\"Bebelac HA1 400g; broad existing HA record must be independently disambiguated before mapping.\"},{\"key\":\"family:simorgh-ferrosomal-30\",\"page\":\"https://nariix.com/خرید/مکمل-کمک-درمانی-کودک/pid_44557235/قطره-آهن-فروزومال-سیمرغ-دارو-عطار-30-میلی-لیتر/\",\"expected\":\"Ferrosomal drops 30 mL, not 30 capsules.\"}]")
def load(name,file):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def run(out):
    if out==ROOT or ROOT in out.parents:raise ValueError("external output required")
    (out/"originals").mkdir(parents=True,exist_ok=False)
    d=load("discovery","discover-catalog-image-links.py")
    a=load("acquisition","acquire-discovered-catalog-batch0.py")
    d.HOSTS.add("nariix.com");a.HOSTS.add("nariix.com")
    catalog={r["key"] for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    rows=[]
    for item in ROWS:
        key,page=item["key"],item["page"]
        if key not in catalog:raise ValueError("unknown key")
        r=dict(productKey=key,sourcePage=page,expectedIdentity=item["expected"],status="not_acquired",photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified",candidates=[],errors=[])
        try:
            meta=d.parse(page,d.fetch(page));r["pageTitle"]=meta["pageTitle"]
            for i,c in enumerate(meta["candidates"][:3]):
                url=c["url"]
                if urlsplit(url).hostname!="nariix.com":continue
                try:
                    raw,fmt,w,h,final=a.acquire(url,"nariix.com")
                    if min(w,h)<300:raise ValueError("insufficient resolution")
                    file="originals/"+key.replace(":","--")+"-"+str(i)+"."+a.FORMATS[fmt]
                    (out/file).write_bytes(raw)
                    r["candidates"].append(dict(file=file,sha256=hashlib.sha256(raw).hexdigest(),width=w,height=h,sourceImageUrl=url,finalUrl=final,sourceKind=c["sourceKind"]))
                    r["status"]="candidate_unreviewed"
                except (OSError,ValueError) as e:r["errors"].append(str(e)[:200])
        except (OSError,ValueError,LookupError) as e:r["errors"].append(str(e)[:200])
        rows.append(r)
    counts=Counter(c["sha256"] for r in rows for c in r["candidates"])
    report=dict(mode="private_unverified_candidates",attemptedUnits=len(rows),originalFilesAcquired=sum(counts.values()),uniqueDigests=len(counts),unitsWithCandidates=sum(bool(r["candidates"]) for r in rows),approvedPhotos=0,rows=rows)
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":run(Path(sys.argv[1]).resolve())
