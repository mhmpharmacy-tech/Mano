"""Preserve checksum-pinned historical Iranian packaging evidence, not approved photos."""
import hashlib
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"docs/review/packshots/20261206-batch8"
ARTIFACT=15977335425
ARCHIVE="b4462272be9b09bb39feaf8eec8ac04ac9711e3f125a79f73f4c246820d83fa2"
IDS={"peliom-behshad","dayonix-irofix-forte-drops-30"}
FORMATS={".jpg":"JPEG",".png":"PNG",".webp":"WEBP"}
SOURCE=json.loads((ROOT/"scripts/photo-review/iran-retail-packshots-batch8.json").read_text())
SOURCES={r["id"]:r for r in SOURCE["sources"]}

def require(ok,msg):
    if not ok:
        raise ValueError(msg)

def sha(b):
    return hashlib.sha256(b).hexdigest()

def validate(r,b):
    name=r["file"]
    ident=r["productKey"].split(":",1)[1]
    require(ident in IDS and Path(name).stem==ident and Path(name).suffix in FORMATS and name==Path(name).name,"unexpected file name")
    require(r["productKey"]=="family:"+ident and SOURCES[ident]["url"]==r["sourceImageUrl"],"incorrect source")
    require(r["artifactId"]==ARTIFACT and r["archiveSha256"]==ARCHIVE,"incorrect provenance")
    pinned={"peliom-behshad":("a88955b1905678f2a48d4939220ba95f9c91e145df24416a243c6dbff7b6ffd5",800,800),"dayonix-irofix-forte-drops-30":("0a054d067562f31f94c4901dd3df70d577e8efbc3f747d076d9b132059856344",555,700)}
    require((r["sha256"],r["width"],r["height"])==pinned[ident],"pinned source mismatch")
    require(all(r[k] is False for k in ("photoApproved","labelVerified","clinicalApproved","runtimeImported","currentPackVerified")),"review boundary violated")
    require(0<len(b)<=12000000 and len(b)==r["bytes"] and sha(b)==r["sha256"],"invalid image bytes")
    with Image.open(io.BytesIO(b)) as img:
        require(img.format==FORMATS[Path(name).suffix] and img.size==(r["width"],r["height"]) and min(img.size)>=100 and img.width*img.height<=20000000,"image format or dimension mismatch")
        img.verify()

def verify():
    m=json.loads((OUT/"manifest.json").read_text())
    rows=m["entries"]
    require(m["schemaVersion"]==1 and m["mode"]=="historical_review_only" and len(rows)==2 and {r["productKey"] for r in rows}=={"family:"+i for i in IDS},"invalid manifest")
    require({p.name for p in OUT.iterdir()}=={"manifest.json",*(r["file"] for r in rows)},"unexpected stored files")
    hashes=set()
    for r in rows:
        validate(r,(OUT/r["file"]).read_bytes())
        require(r["sha256"] not in hashes,"duplicate reference")
        hashes.add(r["sha256"])
    data=ROOT/"src/data/catalog-review"
    for filename,field in [("photo-approvals.json","approved"),("photo-candidates.json","candidates"),("family-photo-candidates.json","candidates"),("family-photo-library.json","entries"),("family-reference-photos.json","entries")]:
        registry=json.loads((data/filename).read_text())
        require(not hashes.intersection(e["sha256"] for e in registry[field]),"historical image entered runtime")
    print("Two historical references preserved, no runtime or clinical approval.")
    for r in rows:
        print(r["productKey"],r["sha256"],r["width"],r["height"])

def preserve(path):
    raw=Path(path).read_bytes()
    require(sha(raw)==ARCHIVE,"archive checksum mismatch")
    rows=[]
    payload={}
    with ZipFile(io.BytesIO(raw)) as z:
        report=json.loads(z.read("acquisition-report.json"))
        require(report["mode"]=="unverified_originals_only" and report["acquiredReferences"]==2 and report["approvedPhotos"]==0 and len(report["records"])==2 and {r["id"] for r in report["records"]}==IDS,"invalid acquisition report")
        for r in report["records"]:
            ident=r["id"]
            require(r["productKeys"]==["family:"+ident] and r["url"]==SOURCES[ident]["url"] and r["status"]=="REFERENCE_ACQUIRED_PENDING_VISUAL_REVIEW","source mismatch")
            require(all(r[k] is False for k in ("photoApproved","labelVerified","assetImported")),"unexpected approval")
            name=r["file"]
            require(Path(name).name==name and Path(name).stem==ident and Path(name).suffix in FORMATS and z.namelist().count(name)==1,"invalid ZIP member")
            b=z.read(name)
            row=dict(productKey="family:"+ident,file=name,sourceImageUrl=r["url"],artifactId=ARTIFACT,archiveSha256=ARCHIVE,sha256=r["sha256"],bytes=r["bytes"],width=r["width"],height=r["height"],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,currentPackVerified=False,limitation="Historical 2022 retailer/editorial evidence only, unmodified bytes; current pack and reuse rights not independently confirmed.")
            validate(row,b)
            rows.append(row)
            payload[name]=b
        require(sorted(z.namelist())==sorted(["acquisition-report.json",*payload]),"unexpected archive contents")
    OUT.mkdir(parents=True,exist_ok=True)
    require(not any(OUT.iterdir()),"refusing to overwrite")
    for name,b in payload.items():
        (OUT/name).write_bytes(b)
    (OUT/"manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="historical_review_only",entries=rows),indent=2)+"\n")
    verify()

if __name__=="__main__":
    require(len(sys.argv)==2,"provide archive path or --verify")
    verify() if sys.argv[1]=="--verify" else preserve(sys.argv[1])
