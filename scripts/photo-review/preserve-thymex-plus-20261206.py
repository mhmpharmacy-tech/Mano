"""Preserve unmodified Thymex Plus retailer-served bytes; no runtime or approval changes."""
import hashlib
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/review/packshots/20261206-batch7"
ARTIFACT = 15976506457
ARCHIVE = "861112cf795e69c2d9135fecb56700d9460322342f78491decdfe68e56c9c23f"
KEY = "family:thymex-plus-irandarouk-140"
URL = "https://rx1.ir/wp-content/uploads/2026/10/out-7079-in00-hero-600x600.webp"
NAME = "thymex-plus-irandarouk-140.webp"

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(b):
    return hashlib.sha256(b).hexdigest()

def validate_image(b, row):
    require(0 < len(b) <= 1024*1024 and sha(b) == row["sha256"], "image integrity mismatch")
    with Image.open(io.BytesIO(b)) as img:
        require(img.format == "WEBP" and img.size == (row["width"], row["height"]) and min(img.size) >= 100, "format/dimension mismatch")
        img.verify()

def verify():
    m = json.loads((OUT/"manifest.json").read_text())
    require(m["schemaVersion"] == 1 and m["mode"] == "review_only" and len(m["entries"]) == 1, "bad manifest")
    r = m["entries"][0]
    require(r["productKey"] == KEY and r["file"] == NAME and r["sourceImageUrl"] == URL and r["artifactId"] == ARTIFACT and r["archiveSha256"] == ARCHIVE, "provenance mismatch")
    require(r["sha256"] == "2f5bafa7fe66bce500024b41f1f5fcdb6e9e8c56ab648883629e8b34c0bd01aa" and (r["width"], r["height"]) == (600,600), "pinned source mismatch")
    require(all(r[f] is False for f in ("photoApproved","labelVerified","clinicalApproved","runtimeImported")), "review-only boundary violated")
    require({p.name for p in OUT.iterdir()} == {NAME,"manifest.json"}, "unexpected files")
    validate_image((OUT/NAME).read_bytes(), r)
    data = ROOT / "src/data/catalog-review"
    for filename, field in [("photo-approvals.json","approved"),("photo-candidates.json","candidates"),("family-photo-candidates.json","candidates"),("family-photo-library.json","entries"),("family-reference-photos.json","entries")]:
        registry = json.loads((data/filename).read_text())
        require(r["sha256"] not in {e["sha256"] for e in registry[field]}, "unexpected runtime import")
    print("Thymex Plus retailer reference verified; review only:", r["sha256"], r["width"], r["height"])

def preserve(path):
    raw = Path(path).read_bytes()
    require(sha(raw) == ARCHIVE, "archive checksum mismatch")
    with ZipFile(io.BytesIO(raw)) as z:
        require(sorted(z.namelist()) == sorted([NAME,"acquisition-report.json"]), "unexpected archive entries")
        report = json.loads(z.read("acquisition-report.json"))
        require(report["mode"] == "unverified_originals_only" and report["acquiredReferences"] == 1 and report["approvedPhotos"] == 0 and len(report["records"]) == 1, "invalid acquisition report")
        r = report["records"][0]
        require(r["productKeys"] == [KEY] and r["url"] == URL and r["file"] == NAME and r["status"] == "REFERENCE_ACQUIRED_PENDING_VISUAL_REVIEW", "wrong source/identity")
        require(all(r[f] is False for f in ("photoApproved","labelVerified","assetImported")), "unexpected approval")
        b = z.read(NAME)
        require(len(b) == r["bytes"], "byte count mismatch")
        validate_image(b, r)
    row = dict(productKey=KEY,file=NAME,sourceImageUrl=URL,artifactId=ARTIFACT,archiveSha256=ARCHIVE,sha256=r["sha256"],width=r["width"],height=r["height"],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,limitation="Unmodified retailer-served derivative; watermark retained, no physical label verification or independent rights confirmation.")
    OUT.mkdir(parents=True,exist_ok=True)
    require(not any(OUT.iterdir()), "refusing to overwrite existing evidence")
    (OUT/NAME).write_bytes(b)
    (OUT/"manifest.json").write_text(json.dumps(dict(schemaVersion=1,mode="review_only",entries=[row]),indent=2)+"\n")
    verify()

if __name__ == "__main__":
    require(len(sys.argv)==2,"provide archive path or --verify")
    verify() if sys.argv[1]=="--verify" else preserve(sys.argv[1])
