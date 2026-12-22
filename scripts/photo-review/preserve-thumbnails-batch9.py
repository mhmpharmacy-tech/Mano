"""Preserve checksum-pinned retailer thumbnails as reference evidence only."""
import hashlib,io,json,sys
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"docs/review/packshots/20261206-batch9"
ARTIFACT=15977124020
ARCHIVE="6a04c353392cc532e55b3252504e08d6bffe85ee06b74c92be11d0266a046990"
SOURCES={r["id"]:r for r in json.loads((ROOT/"scripts/photo-review/iran-retail-packshots-batch9.json").read_text())["sources"]}
FORMATS={".jpg":"JPEG",".png":"PNG",".webp":"WEBP"}
def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def validate(r,b):
    name=r["file"]; ident=r["id"]
    require(ident in SOURCES and Path(name).name==name and Path(name).stem==ident and Path(name).suffix in FORMATS,"unsafe image path")
    require(r["productKey"]==SOURCES[ident]["productKeys"][0] and r["sourceImageUrl"]==SOURCES[ident]["url"],"source mismatch")
    require(r["artifactId"]==ARTIFACT and r["archiveSha256"]==ARCHIVE,"provenance mismatch")
    pinned={"peliom-plus-behshad-120-front-carton":"cd69875b7b875be33fd004f2ab422be83fbf65564d676075607de4fa722e853e","peliom-plus-behshad-120-carton-and-bottle":"205739cfcf8c8196170bd5a0b7c89b86c425f287079d7302d1d582ca43dbbd35","peliom-plus-behshad-120-side-panel":"da868d221f3614bcff7c294020c845445e04d00342040f035695be1e2ebd728e","dayonix-irofix-drops-30-front-carton":"dc10995084076c56ec7decf0fb6c4371df3deb6ee08f0f60fb104896fb07a4ec","dayonix-irofix-drops-30-back-panel":"83696a0099c845e26583fe92b264b25f8be0dc4b515b210777147a08a01c2982"}
    require(r["sha256"]==pinned[ident],"pinned source mismatch")
    require(all(r[k] is False for k in ("photoApproved","labelVerified","clinicalApproved","runtimeImported","currentPackVerified")),"review boundary violated")
    require(0<len(b)<=1024*1024 and len(b)==r["bytes"] and sha(b)==r["sha256"],"invalid image bytes")
    with Image.open(io.BytesIO(b)) as img:
        require(img.format==FORMATS[Path(name).suffix] and img.size==(r["width"],r["height"]) and img.size==(150,150),"unexpected thumbnail format or size")
        img.verify()
def verify():
    m=json.loads((OUT/"manifest.json").read_text())
    rows=m["entries"]
    require(m["schemaVersion"]==1 and m["mode"]=="thumbnail_review_only" and len(rows)==len(SOURCES)==5 and {r["id"] for r in rows}==set(SOURCES),"invalid manifest")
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
    print("Five source thumbnails preserved; no runtime or clinical approval.")
def preserve(path):
    raw=Path(path).read_bytes()
    require(sha(raw)==ARCHIVE,"archive checksum mismatch")
    rows=[];payload={}
    with ZipFile(io.BytesIO(raw)) as z:
        report=json.loads(z.read("acquisition-report.json"))
        require(report["mode"]=="unverified_originals_only" and report["acquiredReferences"]==5 and report["approvedPhotos"]==0 and len(report["records"])==5 and {r["id"] for r in report["records"]}==set(SOURCES),"invalid acquisition report")
        for r in report["records"]:
            ident=r["id"];name=r["file"]
            require(r["productKeys"]==SOURCES[ident]["productKeys"] and r["url"]==SOURCES[ident]["url"] and r["status"]=="REFERENCE_ACQUIRED_PENDING_VISUAL_REVIEW","source mismatch")
            require(all(r[k] is False for k in ("photoApproved","labelVerified","assetImported")),"unexpected approval")
            require(Path(name).name==name and Path(name).stem==ident and Path(name).suffix in FORMATS and z.namelist().count(name)==1,"invalid ZIP member")
            b=z.read(name)
            row=dict(id=ident,productKey=r["productKeys"][0],file=name,sourceImageUrl=r["url"],artifactId=ARTIFACT,archiveSha256=ARCHIVE,sha256=r["sha256"],bytes=r["bytes"],width=r["width"],height=r["height"],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,currentPackVerified=False,limitation="Unmodified small retailer reference; no readable quantitative label or verified current package.")
            validate(row,b);rows.append(row);payload[name]=b
        require(sorted(z.namelist())==sorted(["acquisition-report.json",*payload]),"unexpected ZIP contents")
    OUT.mkdir(parents=True,exist_ok=True)
    require(not any(OUT.iterdir()),"refusing to overwrite")
    for name,b in payload.items(): (OUT/name).write_bytes(b)
    (OUT/"manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="thumbnail_review_only",entries=rows),indent=2)+"\n")
    verify()
if __name__=="__main__":
    require(len(sys.argv)==2,"provide archive path or --verify")
    verify() if sys.argv[1]=="--verify" else preserve(sys.argv[1])
