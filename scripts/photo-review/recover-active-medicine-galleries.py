"""Search actual Iranian medicine package galleries for active private-library gaps.
Review evidence only; no runtime import, label verification or publication approval.
"""
import argparse, hashlib, importlib.util, json, re, time
from collections import Counter
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
REPORTS=ROOT/"docs/review/catalog-photo-discovery"
def load(p): return json.loads(p.read_text(encoding="utf-8"))
def module(name,file):
    s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
g=module("gallery","acquire-v16-irc-gallery.py")
blocked=module("quarantine","recover-active-gap-binaries.py")
PAGE=re.compile(r"https://pillix[.]ir/medicine/med-[a-z0-9]+/?")
Image.MAX_IMAGE_PIXELS=20_000_000
def plan(queue, targets, old):
    previous={r["page"].rstrip("/") for r in old["ircRows"]}
    keys=set(targets["groupRepresentativeKeys"])
    by_key={m["key"]:u for u in queue["units"] for m in u["members"] if m["key"] in u["activeReviewKeys"]}
    assert len(keys)==80 and keys<=by_key.keys()
    rows=[]
    for key in sorted(keys):
        u=by_key[key]
        if u["group"][0]!="medicine":continue
        active=set(u["activeReviewKeys"])
        pages=sorted({(m["key"],p.rstrip("/")) for m in u["members"] if m["key"] in active
                      for p in m["productPages"] if PAGE.fullmatch(p)},
                     key=lambda pair:(pair[1] in previous,pair[0]!=key,pair))
        rows.append(dict(targetKey=key,group=u["group"],activeKeys=sorted(active),
                         pages=[dict(productKey=k,page=p,previouslyAttempted=p in previous) for k,p in pages[:2]]))
    assert len({tuple(r["group"]) for r in rows})==len(rows)
    return rows
def run_row(row,out,denied):
    r=dict(**row,status="not_acquired",attempts=[],photoApproved=False,labelVerified=False,
           clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False,reusePermission="not_verified")
    for p in row["pages"]:
        attempt=dict(**p,candidateLinks=[],errors=[]);r["attempts"].append(attempt)
        try:
            attempt["candidateLinks"]=g.package_links(g.discovery.fetch(p["page"]))
            for url in attempt["candidateLinks"][:2]:
                try:
                    raw,fmt,w,h,final=g.acquisition.acquire(url,"irc.fda.gov.ir")
                    digest=hashlib.sha256(raw).hexdigest()
                    if final!=url or not g.ATTACH.fullmatch(final):raise ValueError("unexpected attachment redirect")
                    if digest in denied:raise ValueError("historical rejected hash")
                    if min(w,h)<250:raise ValueError("low resolution")
                    # The file belongs to the exact source member, not to another brand.
                    name="originals/"+p["productKey"].replace(":","--")+"."+g.acquisition.FORMATS[fmt]
                    (out/name).write_bytes(raw)
                    r.update(status="candidate_unreviewed",sourceMemberKey=p["productKey"],sourcePage=p["page"],
                             sourceImageUrl=url,file=name,sha256=digest,width=w,height=h)
                    return r
                except (OSError,ValueError,Image.DecompressionBombError) as e:
                    attempt["errors"].append(dict(url=url,errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:160]))
                finally:time.sleep(1)
        except (OSError,ValueError,LookupError) as e:
            attempt["errors"].append(dict(errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:160]))
        finally:time.sleep(1)
    return r
def main():
    p=argparse.ArgumentParser()
    p.add_argument("queue",type=Path);p.add_argument("output",type=Path)
    p.add_argument("--offset",type=int,required=True);p.add_argument("--limit",type=int,default=20)
    args=p.parse_args()
    assert args.offset>=0 and 1<=args.limit<=20
    out=args.output.resolve()
    assert out!=ROOT and ROOT not in out.parents
    rows=plan(load(args.queue),load(REPORTS/"20261212-active-private-gap-targets.json"),
              load(REPORTS/"20261207-v16-finalization-batch.json"))
    denied=set(blocked.REJECTED)|{x["sha256"] for x in load(ROOT/"src/data/catalog-review/photo-exclusions.json")["blocked"]}
    denied.add("c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00")
    out.mkdir(parents=True,exist_ok=False);(out/"originals").mkdir()
    selected=rows[args.offset:args.offset+args.limit]
    # Sequential requests per runner, with existing exact HTTPS host and timeout controls.
    results=[run_row(r,out,denied) for r in selected]
    counts=Counter(r["sha256"] for r in results if "sha256" in r)
    for r in results:
        if "sha256" in r:
            assert r["sourceMemberKey"] in r["activeKeys"]
            if counts[r["sha256"]]>1:r["status"]="duplicate_identity_hold"
    report=dict(schemaVersion=1,mode="review_only",totalMedicineGroups=len(rows),offset=args.offset,
                attemptedGroups=len(results),groupsWithGalleryLinks=sum(any(a["candidateLinks"] for a in r["attempts"]) for r in results),
                acquired=sum("file" in r for r in results),uniqueDigests=len(counts),approvedPhotos=0,rows=results)
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":main()
