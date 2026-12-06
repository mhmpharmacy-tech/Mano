"""Preserve original bytes; permit only the pinned Fefol reference in explicit review builds."""
import hashlib
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/review/packshots/20261206-batch2"
ARCHIVES = {
    15918590709: "30f352d4838261d4a6b180bcbf121f3356709400a3f84e1988dbd3689aacd54f",
    15922585445: "1a34e570a2c45c0be442fdd5a3924ce1b4ec0eb4f6647df38666cfe24a1e075d",
}
ROWS = [
    ("fefol-kids-immunity-120",15922585445,"webp","a6b41bdb9f5e2c53913c4c670573616ab617e114ddc30bb929f738c016f8218c",1090,1438,"Manufacturer rendered packaging; formula and physical label unverified."),
    ("dayonix-irofix-syrup-150",15918590709,"jpg","db5fd9cff86cbbbeca33a548919a94d09fbf4ccd638f433d339ffdec1226f1f0",720,720,"Front shows Phoenix Irofix; exact manufacturer, concentration and age directions unverified."),
    ("vitane-vitaglobin-tonic-200",15918590709,"jpg","b19e2d270a5ce45d890367d32f91eab865c5011d75df346bc6b7f946fcc9e938",720,720,"Origin conflict and quantitative formula unverified."),
]

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(b):
    return hashlib.sha256(b).hexdigest()

def validate():
    priority = json.loads((ROOT / "docs/review/iran-packshot-priority-20261204.json").read_text())
    refs = {r["productKey"]:r["visualEvidence"] for r in priority["items"] if "visualEvidence" in r}
    ledger = json.loads((ROOT / "docs/review/packshot-owner-permission-20261206.json").read_text())
    require(ledger["permission"]["status"] == "owner_attested" and ledger["mode"] == "review_only", "permission missing")
    entries = []
    for key, aid, ext, digest, width, height, limitation in ROWS:
        ref = refs["family:"+key]
        require(aid in ledger["archiveIds"] and ref["sourceArtifact"] == aid, "archive scope mismatch")
        require(ref["originalAcquired"] is True and ref["originalVisuallyInspected"] is True, "original evidence missing")
        require(ref["originalSha256"] == digest and (ref["width"],ref["height"]) == (width,height), "source evidence mismatch")
        entries.append(dict(productKey="family:"+key, file=key+"."+ext, artifactId=aid, archiveSha256=ARCHIVES[aid], sha256=digest, width=width,height=height, sourceImageUrl=ref["imageUrl"], reusePermission="owner_attested", photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,limitation=limitation))
    return dict(schemaVersion=1,mode="review_only",entries=entries)

def check_bytes(b,row):
    require(0 < len(b) <= 1024*1024 and sha(b)==row["sha256"], "image hash mismatch")
    with Image.open(io.BytesIO(b)) as im:
        require(im.size==(row["width"],row["height"]), "dimension mismatch")
        require(im.format==("JPEG" if row["file"].endswith(".jpg") else "WEBP"), "format mismatch")
        im.verify()

def verify(manifest):
    require(json.loads((OUT/"manifest.json").read_text())==manifest,"manifest mismatch")
    require({p.name for p in OUT.iterdir()}=={"manifest.json",*(r["file"] for r in manifest["entries"])},"unexpected files")
    hashes=set()
    for r in manifest["entries"]:
        check_bytes((OUT/r["file"]).read_bytes(),r)
        require(r["sha256"] not in hashes,"duplicate")
        hashes.add(r["sha256"])
    data=ROOT/"src/data/catalog-review"
    for filename,field in [("photo-approvals.json","approved"),("photo-candidates.json","candidates"),("family-photo-candidates.json","candidates"),("family-photo-library.json","entries"),("family-reference-photos.json","entries")]:
        registry=json.loads((data/filename).read_text())
        overlap = hashes.intersection(e["sha256"] for e in registry[field])
        if filename == "family-reference-photos.json":
            allowed = [e for e in registry[field] if e["sha256"] in hashes]
            require(allowed == [dict(category="supplement",id="fefol-kids-immunity-120",sha256="a6b41bdb9f5e2c53913c4c670573616ab617e114ddc30bb929f738c016f8218c",originalSha256="a6b41bdb9f5e2c53913c4c670573616ab617e114ddc30bb929f738c016f8218c",sourceImageUrl="https://ofoghdarou.com/_m/a6b41bdb9f5e2c53.webp",cropXYXY=None,scope="exact_product_reference_only",reusePermission="owner_attested",photoApproved=False,labelVerified=False,clinicalApproved=False)], "unexpected batch2 review display mapping")
            require(overlap == {"a6b41bdb9f5e2c53913c4c670573616ab617e114ddc30bb929f738c016f8218c"},"unexpected batch2 review image")
        else:
            require(not overlap,"review-only image found in runtime registry")
    print("Three original references verified; only pinned Fefol display in explicit review builds.")

def main():
    manifest=validate()
    if len(sys.argv)==2 and sys.argv[1]=="--verify":
        verify(manifest)
        return
    require(len(sys.argv)==2,"provide archive directory or --verify")
    inbox=Path(sys.argv[1])
    payload={}
    for aid,digest in ARCHIVES.items():
        raw=(inbox/(str(aid)+".zip")).read_bytes()
        require(sha(raw)==digest,"archive hash mismatch")
        with ZipFile(io.BytesIO(raw)) as archive:
            for r in manifest["entries"]:
                if r["artifactId"]==aid:
                    require(archive.namelist().count(r["file"])==1,"unexpected ZIP member")
                    b=archive.read(r["file"])
                    check_bytes(b,r)
                    payload[r["file"]]=b
    require(len(payload)==3,"incomplete batch")
    OUT.mkdir(parents=True,exist_ok=True)
    require(not any(OUT.iterdir()),"refusing to overwrite review assets")
    for name,b in payload.items():
        (OUT/name).write_bytes(b)
    (OUT/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
    verify(manifest)

if __name__=="__main__":
    main()
