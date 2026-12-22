"""Preserve checksum-pinned Feroglobin package views as reference evidence only."""
import hashlib,io,json,sys
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"docs/review/packshots/20261206-batch10"
ARTIFACT=15977876644
ARCHIVE="80423c6ceabb653014964b805bf2cd7a3e8a2fb769d67fce73496f3516c2e89a"
SOURCES={r["id"]:r for r in json.loads((ROOT/"scripts/photo-review/iran-retail-packshots-batch10.json").read_text())["sources"]}
FORMATS={".jpg":"JPEG",".png":"PNG",".webp":"WEBP"}
def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def validate(r,b):
    name=r["file"]; ident=r["id"]
    require(ident in SOURCES and Path(name).name==name and Path(name).stem==ident and Path(name).suffix in FORMATS,"unsafe image path")
    require(r["productKey"]==SOURCES[ident]["productKeys"][0] and r["sourceImageUrl"]==SOURCES[ident]["url"],"source mismatch")
    require(r["artifactId"]==ARTIFACT and r["archiveSha256"]==ARCHIVE,"provenance mismatch")
    pinned={"feroglobin-b12-front":["8c929f866c7138acd2cfcbbedfc6047222179007a3ce9219cbe75bd5398870b4",150,150],"feroglobin-b12-back":["8a7bec3c2c9819937845414faf29e1b500e9ac95f42c36c4aa32099263563ec7",768,768],"feroglobin-plus-front":["e2ac7bf0f2bbe3117240163c6c7dc1c01255a5849fa372b05091efb04d7a0c8f",600,600],"feroglobin-plus-side":["30358682efd0e9c86eea8f10b3a4fe771ed2f8741dd6b1b1cc844163b52a9335",768,768]}
    require([r["sha256"],r["width"],r["height"]]==pinned[ident],"pinned source mismatch")
    require(all(r[k] is False for k in ("photoApproved","labelVerified","clinicalApproved","runtimeImported","currentPackVerified")),"review boundary violated")
    require(0<len(b)<=12000000 and len(b)==r["bytes"] and sha(b)==r["sha256"],"invalid image bytes")
    with Image.open(io.BytesIO(b)) as img:
        require(img.format==FORMATS[Path(name).suffix] and img.size==(r["width"],r["height"]) and min(img.size)>=100 and img.width*img.height<=20000000,"unexpected thumbnail format or size")
        img.verify()
def verify():
    m=json.loads((OUT/"manifest.json").read_text())
    rows=m["entries"]
    require(m["schemaVersion"]==1 and m["mode"]=="retailer_review_only" and len(rows)==len(SOURCES)==4 and {r["id"] for r in rows}==set(SOURCES),"invalid manifest")
    require({p.name for p in OUT.iterdir()}=={"manifest.json",*(r["file"] for r in rows)},"unexpected stored files")
    hashes=set()
    for r in rows:
        validate(r,(OUT/r["file"]).read_bytes())
        require(r["sha256"] not in hashes,"duplicate reference")
        hashes.add(r["sha256"])
    data=ROOT/"src/data/catalog-review"
    for filename,field in [("photo-approvals.json","approved"),("photo-candidates.json","candidates"),("family-photo-candidates.json","candidates"),("family-photo-library.json","entries"),("family-reference-photos.json","entries")]:
        registry=json.loads((data/filename).read_text())
        require(not hashes.intersection(e["sha256"] for e in registry[field]),"thumbnail entered runtime")
    print("Four source package views preserved; no runtime or clinical approval.")
def preserve(path):
    raw=Path(path).read_bytes()
    require(sha(raw)==ARCHIVE,"archive checksum mismatch")
    rows=[];payload={}
    with ZipFile(io.BytesIO(raw)) as z:
        report=json.loads(z.read("acquisition-report.json"))
        require(report["mode"]=="unverified_originals_only" and report["acquiredReferences"]==4 and report["approvedPhotos"]==0 and len(report["records"])==4 and {r["id"] for r in report["records"]}==set(SOURCES),"invalid acquisition report")
        for r in report["records"]:
            ident=r["id"];name=r["file"]
            require(r["productKeys"]==SOURCES[ident]["productKeys"] and r["url"]==SOURCES[ident]["url"] and r["status"]=="REFERENCE_ACQUIRED_PENDING_VISUAL_REVIEW","source mismatch")
            require(all(r[k] is False for k in ("photoApproved","labelVerified","assetImported")),"unexpected approval")
            require(Path(name).name==name and Path(name).stem==ident and Path(name).suffix in FORMATS and z.namelist().count(name)==1,"invalid ZIP member")
            b=z.read(name)
            row=dict(id=ident,productKey=r["productKeys"][0],file=name,sourceImageUrl=r["url"],artifactId=ARTIFACT,archiveSha256=ARCHIVE,sha256=r["sha256"],bytes=r["bytes"],width=r["width"],height=r["height"],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,currentPackVerified=False,limitation="Unmodified retailer reference; visible label evidence not physical package verification or clinical approval.")
            validate(row,b);rows.append(row);payload[name]=b
        require(sorted(z.namelist())==sorted(["acquisition-report.json",*payload]),"unexpected ZIP contents")
    OUT.mkdir(parents=True,exist_ok=True)
    require(not any(OUT.iterdir()),"refusing to overwrite")
    for name,b in payload.items(): (OUT/name).write_bytes(b)
    (OUT/"manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="retailer_review_only",entries=rows),indent=2)+"\n")
    verify()
if __name__=="__main__":
    require(len(sys.argv)==2,"provide archive path or --verify")
    verify() if sys.argv[1]=="--verify" else preserve(sys.argv[1])
