"""Preserve the previously recovered Folimax source for identification only."""
import hashlib,io,json,sys
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"docs/review/packshots/20261206-folimax"
ARTIFACT=15862282213
ARCHIVE="51021b5073e1de3c3a76ac15976bb7dc57ca17589aebc8788d280ea1dc1608b9"
SHA="3df25610b97cf93001fa31f6240e50279c713d4b00cd285eae5f3e1659c5cd95"
KEY="family:alltone-folimax-30"
URL="https://api.sabads.com/api/v1/media/01M6AR7Q8FH738ZWW2VXFDKJ7T/variants/product_main/3df25610b97cf93001fa31f6240e5027"
FORMATS={"JPEG":".jpg","PNG":".png","WEBP":".webp"}
def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def extension(b):
    require(0<len(b)<=12000000 and sha(b)==SHA,"source hash mismatch")
    with Image.open(io.BytesIO(b)) as img:
        require(img.format in FORMATS and img.size==(720,720),"unexpected image")
        ext=FORMATS[img.format]
        img.verify()
    return ext
def verify():
    m=json.loads((OUT/"manifest.json").read_text())
    require(m["mode"]=="identification_only" and m["schemaVersion"]==1 and len(m["entries"])==1,"invalid manifest")
    r=m["entries"][0]
    require(r["productKey"]==KEY and r["artifactId"]==ARTIFACT and r["archiveSha256"]==ARCHIVE and r["sha256"]==SHA and r["sourceImageUrl"]==URL,"incorrect provenance")
    require(r["reusePermission"]=="owner_attested" and all(r[k] is False for k in ("photoApproved","labelVerified","clinicalApproved","runtimeImported","pediatricEligibilityVerified")),"review boundary violated")
    require(r["file"] in {"alltone-folimax-30"+x for x in FORMATS.values()},"unsafe path")
    b=(OUT/r["file"]).read_bytes()
    require(r["file"]=="alltone-folimax-30"+extension(b) and [r["width"],r["height"]]==[720,720],"invalid image manifest")
    require({p.name for p in OUT.iterdir()}=={"manifest.json",r["file"]},"unexpected files")
    permission=json.loads((ROOT/"docs/review/packshot-owner-permission-20261206.json").read_text())
    require(permission["permission"]["status"]=="owner_attested" and ARTIFACT in permission["archiveIds"],"permission not recorded")
    for filename,field in [("photo-approvals.json","approved"),("photo-candidates.json","candidates"),("family-photo-candidates.json","candidates"),("family-photo-library.json","entries"),("family-reference-photos.json","entries")]:
        registry=json.loads((ROOT/"src/data/catalog-review"/filename).read_text())
        require(SHA not in {e["sha256"] for e in registry[field]},"unexpected runtime import")
    print("Folimax source preserved for identification only; pediatric eligibility unresolved.")
def preserve(path):
    raw=Path(path).read_bytes()
    require(sha(raw)==ARCHIVE,"archive checksum mismatch")
    matches=[]
    with ZipFile(io.BytesIO(raw)) as z:
        for i in z.infolist():
            if i.is_dir() or i.file_size>12000000: continue
            b=z.read(i)
            if sha(b)==SHA: matches.append((i.filename,b))
    require(len(matches)==1,"expected one checksum-pinned source")
    member,b=matches[0]
    name="alltone-folimax-30"+extension(b)
    OUT.mkdir(parents=True,exist_ok=True)
    require(not any(OUT.iterdir()),"refusing to overwrite")
    (OUT/name).write_bytes(b)
    row=dict(productKey=KEY,file=name,originalMember=member,sourceImageUrl=URL,artifactId=ARTIFACT,archiveSha256=ARCHIVE,sha256=SHA,width=720,height=720,reusePermission="owner_attested",photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,pediatricEligibilityVerified=False,limitation="Prior front review reported preconception, pregnancy and breastfeeding. Not verified for pediatric use; no dose or recommendation.")
    (OUT/"manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="identification_only",entries=[row]),indent=2)+"\n")
    verify()
if __name__=="__main__":
    require(len(sys.argv)==2,"provide archive path or --verify")
    verify() if sys.argv[1]=="--verify" else preserve(sys.argv[1])
