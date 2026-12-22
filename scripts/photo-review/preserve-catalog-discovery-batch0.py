"""Preserve first discovery batch as unverified link evidence, not as approved photos."""
import hashlib,io,json,sys
from pathlib import Path
from urllib.parse import urlparse
from zipfile import ZipFile
ROOT=Path(__file__).resolve().parents[2]
ARTIFACT=15982690476
DIGEST="2dd4ab934d5c30a13670cddc7f4c6b15f9cd5a441d5f78cb6dff1e32421b1141"
OUT=ROOT/"docs/review/catalog-photo-discovery/20261206-batch0.json"
def require(ok,msg):
    if not ok: raise ValueError(msg)
def https(value):
    try:
        p=urlparse(value)
        return isinstance(value,str) and len(value)<=4096 and p.scheme=="https" and bool(p.hostname) and p.port in (None,443) and not p.username and not p.password
    except (ValueError,TypeError):return False
def main(path):
    raw=Path(path).read_bytes()
    require(len(raw)<=2_000_000 and hashlib.sha256(raw).hexdigest()==DIGEST,"archive checksum mismatch")
    with ZipFile(io.BytesIO(raw)) as z:
        require(z.namelist()==["discovered-image-links.json"],"unexpected archive contents")
        require(z.getinfo("discovered-image-links.json").file_size<=2_000_000,"report too large")
        report=json.loads(z.read("discovered-image-links.json"))
    require(report["schemaVersion"]==1 and report["mode"]=="unverified_source_metadata_only" and report["attemptedGroups"]==80 and report["groupsWithCandidateLinks"]==49 and report["imageFilesAcquired"]==0 and len(report["rows"])==80,"unexpected discovery summary")
    items={r["key"]:r for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text())["items"]}
    seen=set()
    for r in report["rows"]:
        key=r["productKey"]
        require(key in items and r["page"] in items[key]["sources"] and https(r["page"]),"product-page identity mismatch")
        group=json.dumps(r["group"],ensure_ascii=False)
        require(group not in seen,"duplicate group")
        seen.add(group)
        require(len(r["candidates"])<=6,"too many source candidates")
        for c in r["candidates"]:
            require(https(c["url"]) and c["sourceKind"] in ("product_jsonld","page_metadata"),"invalid source candidate")
            require(all(c.get(k) is False for k in ("photoApproved","labelVerified","clinicalApproved","bytesAcquired")),"unauthorized approval")
    require(sum(bool(r["candidates"]) for r in report["rows"])==49,"candidate count mismatch")
    require(not OUT.exists(),"refusing to overwrite")
    OUT.parent.mkdir(parents=True,exist_ok=True)
    report["provenance"]={"artifactId":ARTIFACT,"archiveSha256":DIGEST,"runId":47636386562}
    OUT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Preserved 80 source-search outcomes, 49 with unverified image links; zero images approved.")
if __name__=="__main__":
    require(len(sys.argv)==2,"provide pinned archive path")
    main(sys.argv[1])
