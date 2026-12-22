"""Preserve checksum-pinned Iranian Althera launch image as review evidence only."""
import hashlib,io,json,sys
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"docs/review/packshots/20261206-batch13"
ARTIFACT=15979594546
ARCHIVE="21d0df306926497a27639e488b287ad113e56c507f6e7074c814d9088fbcc3fa"
ID="althera-iran-launch-400"
KEY="family:nan-althera"
URL="https://behdasht.news/images/news/287752/thumbs/287752.jpg"
FORMATS={".jpg":"JPEG",".png":"PNG",".webp":"WEBP"}
def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def validate(r,b):
    name=r["file"]
    require(Path(name).name==name and Path(name).stem==ID and Path(name).suffix in FORMATS,"unsafe image path")
    require(r["productKey"]==KEY and r["sourceImageUrl"]==URL and r["artifactId"]==ARTIFACT and r["archiveSha256"]==ARCHIVE,"source mismatch")
    require(all(r[k] is False for k in ("photoApproved","labelVerified","clinicalApproved","runtimeImported","currentPackVerified")),"review boundary violated")
    require(0<len(b)<=12000000 and len(b)==r["bytes"] and sha(b)==r["sha256"],"invalid image bytes")
    require((r["sha256"],r["width"],r["height"])==("cbfabebe625c3f8be393b0890619299df42c5816469045c9a00ae2755a5f9c2b",1280,720),"pinned source mismatch")
    with Image.open(io.BytesIO(b)) as img:
        require(img.format==FORMATS[Path(name).suffix] and img.size==(r["width"],r["height"]) and min(img.size)>=100 and img.width*img.height<=20000000,"invalid image dimensions or format")
        img.verify()
def verify():
    m=json.loads((OUT/"manifest.json").read_text())
    require(m["schemaVersion"]==1 and m["mode"]=="launch_press_review_only" and len(m["entries"])==1,"invalid manifest")
    r=m["entries"][0]
    validate(r,(OUT/r["file"]).read_bytes())
    require({p.name for p in OUT.iterdir()}=={"manifest.json",r["file"]},"unexpected files")
    for filename,field in [("photo-approvals.json","approved"),("photo-candidates.json","candidates"),("family-photo-candidates.json","candidates"),("family-photo-library.json","entries"),("family-reference-photos.json","entries")]:
        registry=json.loads((ROOT/"src/data/catalog-review"/filename).read_text())
        require(r["sha256"] not in {e["sha256"] for e in registry[field]},"unapproved launch image entered runtime")
    print("Althera launch image preserved for internal review:",r["sha256"],r["width"],r["height"])
def preserve(path):
    raw=Path(path).read_bytes()
    require(sha(raw)==ARCHIVE,"archive checksum mismatch")
    with ZipFile(io.BytesIO(raw)) as z:
        report=json.loads(z.read("acquisition-report.json"))
        require(report["mode"]=="unverified_originals_only" and report["acquiredReferences"]==1 and report["approvedPhotos"]==0 and len(report["records"])==1,"invalid report")
        r=report["records"][0]
        require(r["id"]==ID and r["productKeys"]==[KEY] and r["url"]==URL and r["status"]=="REFERENCE_ACQUIRED_PENDING_VISUAL_REVIEW","source mismatch")
        require(all(r[k] is False for k in ("photoApproved","labelVerified","assetImported")),"unexpected approval")
        name=r["file"]
        require(Path(name).name==name and Path(name).stem==ID and Path(name).suffix in FORMATS and sorted(z.namelist())==sorted(["acquisition-report.json",name]),"unexpected ZIP members")
        require(0<z.getinfo(name).file_size<=12000000,"oversized image")
        b=z.read(name)
        row=dict(productKey=KEY,file=name,sourceImageUrl=URL,artifactId=ARTIFACT,archiveSha256=ARCHIVE,sha256=r["sha256"],bytes=r["bytes"],width=r["width"],height=r["height"],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,currentPackVerified=False,limitation="Iran launch press image; exact current package, quantitative composition and rights not independently confirmed.")
        validate(row,b)
    OUT.mkdir(parents=True,exist_ok=True)
    require(not any(OUT.iterdir()),"refusing to overwrite")
    (OUT/name).write_bytes(b)
    (OUT/"manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="launch_press_review_only",entries=[row]),indent=2)+"\n")
    verify()
if __name__=="__main__":
    require(len(sys.argv)==2,"provide archive path or --verify")
    verify() if sys.argv[1]=="--verify" else preserve(sys.argv[1])
