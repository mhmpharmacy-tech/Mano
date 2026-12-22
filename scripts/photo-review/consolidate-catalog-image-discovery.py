"""Consolidate checksum-pinned discovery reports without duplicate image units."""
import hashlib,io,json,sys
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[2]
BASE=ROOT/"docs/review/catalog-photo-discovery"
SPECS=[
(15982078133,"8ff66e9d4e5e4f71f9f0f3ccd54ea8bed8443dde0aa036f288fd4b0ac5eb2d99",47637705970,0,80,50,"discovered-image-links.json"),
(15982763170,"5102a1265e775bfc5617dab69f88257523bf4f200dc6d940aa08bcbfa430b699",47637705970,80,80,54,"discovered-image-links.json"),
(15983110529,"9bb0c1e67499f2b7d69135bd14f9c9dea5df9a13db9837f9bd416db4821f2527",47637705970,160,80,47,"discovered-image-links.json"),
(15982759342,"fe00e5fd57d25ac3c72469afaa78dd92dce0bd709d4c06bf863ba8ec96266586",47637705970,240,47,8,"discovered-image-links.json"),
(15982522625,"6d2e11e5a5bccbfd14c43abfc84227e87f86926e93b84a5631c45f4a82937622",47637706219,0,6,4,"exceptions.json"),
]
def req(ok,msg):
    if not ok: raise ValueError(msg)
def https(u):
    try:
        p=urlparse(u)
        return isinstance(u,str) and len(u)<=4096 and p.scheme=="https" and bool(p.hostname) and p.port in (None,443) and not p.username and not p.password
    except (ValueError,TypeError):return False
def group_key(r):return json.dumps(r["group"],ensure_ascii=False,separators=(",",":"))
def validate(report,items,n,c):
    req(report["mode"]=="unverified_source_metadata_only" and report["attemptedGroups"]==n and report["groupsWithCandidateLinks"]==c and report["imageFilesAcquired"]==0 and len(report["rows"])==n,"unexpected summary")
    req(len({group_key(r) for r in report["rows"]})==n,"duplicate unit in report")
    req(sum(bool(r["candidates"]) for r in report["rows"])==c,"candidate count mismatch")
    for r in report["rows"]:
        req(r["productKey"] in items and r["page"] in items[r["productKey"]]["sources"] and https(r["page"]),"invalid source mapping")
        req(len(r["candidates"])<=6,"too many links")
        for a in r["candidates"]:
            req(https(a["url"]) and a["sourceKind"] in ("product_jsonld","page_metadata"),"invalid image URL")
            req(all(a.get(k) is False for k in ("photoApproved","labelVerified","clinicalApproved","bytesAcquired")),"unauthorized approval")
def main(folder):
    items={r["key"]:r for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text())["items"]}
    earlier=json.loads((BASE/"20261206-batch0.json").read_text());validate(earlier,items,80,49)
    reports=[]
    for aid,sha,run,offset,n,c,filename in SPECS:
        raw=(folder/(str(aid)+".zip")).read_bytes()
        req(len(raw)<=2_000_000 and hashlib.sha256(raw).hexdigest()==sha,"archive digest mismatch")
        with ZipFile(io.BytesIO(raw)) as z:
            req(z.namelist()==[filename] and z.getinfo(filename).file_size<=2_000_000,"unexpected archive contents")
            report=json.loads(z.read(filename))
        req(report["offset"]==offset,"offset mismatch")
        validate(report,items,n,c)
        reports.append((report,{"artifactId":aid,"archiveSha256":sha,"runId":run,"offset":offset}))
    current=[r for report,_ in reports for r in report["rows"]]
    req(len(current)==293 and len({group_key(r) for r in current})==293,"overlapping discovery batches")
    merged={}
    for report,provenance in [(earlier,earlier["provenance"]),*reports]:
        for r in report["rows"]:
            key=group_key(r)
            dest=merged.setdefault(key,{"group":r["group"],"attempts":[],"candidates":[]})
            dest["attempts"].append({"productKey":r["productKey"],"page":r["page"],"provenance":provenance,"errorType":r.get("errorType"),"httpStatus":r.get("httpStatus")})
            for a in r["candidates"]:
                if not any(x["url"]==a["url"] and x["productKey"]==r["productKey"] for x in dest["candidates"]):
                    dest["candidates"].append(dict(a,productKey=r["productKey"],page=r["page"],provenance=provenance))
    req(len(merged)==293,"old batch scope changed")
    old={group_key(r) for r in earlier["rows"] if r["candidates"]}
    found=sum(bool(r["candidates"]) for r in merged.values())
    result={"schemaVersion":1,"mode":"consolidated_unverified_source_metadata_only","attemptedUnits":len(merged),"unitsWithCandidateLinks":found,"newUnitsBeyondFirst49":found-len(old),"unitsWithoutLinks":len(merged)-found,"excludedNonProductPages":reports[-1][0]["excludedNonProductPages"],"imageFilesAcquired":0,"units":list(merged.values())}
    path=BASE/"20261206-consolidated-discovery.json"
    req(not path.exists(),"refusing overwrite")
    path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="units"},ensure_ascii=False,indent=2))
if __name__=="__main__":main(Path(sys.argv[1]))
