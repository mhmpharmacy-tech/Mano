#!/usr/bin/env python3
"""Verify the durable review-only packshots without a network or write permission."""
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FOLDER = ROOT / "docs/review/packshots/20261206"

def require(ok, message):
    if not ok:
        raise ValueError(message)

def read(path):
    return json.loads(path.read_text(encoding="utf-8"))

def verify():
    manifest = read(FOLDER / "manifest.json")
    ledger = read(ROOT / "docs/review/packshot-owner-permission-20261206.json")
    priority = read(ROOT / "docs/review/iran-packshot-priority-20261204.json")
    catalog = read(ROOT / "src/data/clinical-rules/unified-product-review.json")
    items = {x["key"]: x for x in catalog["items"]}
    refs = {x["productKey"]: x["visualEvidence"] for x in priority["items"] if "visualEvidence" in x}
    permission = {x["productKey"]: x for x in ledger["initialPreservation"]}
    expected = {"family:bsk-liposofer-forte-30","family:chymublock-kimazi-5","family:chymublock-kimazi-10","family:vivakids-multivitamin-drops-30"}
    require(ledger["permission"]["status"] == "owner_attested" and ledger["mode"] == "review_only", "invalid permission evidence")
    require(manifest["schemaVersion"] == 1 and manifest["mode"] == "review_only", "invalid manifest")
    rows = manifest["entries"]
    require(len(rows) == 4 and {r["productKey"] for r in rows} == expected == set(permission), "incorrect product scope")
    hashes = set()
    filenames = {"manifest.json"}
    for r in rows:
        key = r["productKey"]
        name = key.split(":",1)[1] + ".webp"
        require(r["file"] == name and name not in filenames and key in items, "bad product-file mapping")
        filenames.add(name)
        require(r["reusePermission"] == "owner_attested" and all(r.get(flag) is False for flag in ("photoApproved","labelVerified","clinicalApproved","runtimeImported")), "review-only boundary violated")
        e = refs[key]
        p = permission[key]
        require(e["originalVisuallyInspected"] is True and e["originalAcquired"] is True, "missing original evidence")
        require(r["originalSha256"] == e["originalSha256"] == p["sha256"] and r["artifactId"] == p["artifactId"] and r["sourceImageUrl"] == e["imageUrl"], "source provenance mismatch")
        require(r["cropXYXY"] == p["crop"] == e.get("cropXYXY") and (r["width"],r["height"]) == (e["width"],e["height"]), "source geometry mismatch")
        b = (FOLDER / name).read_bytes()
        digest = hashlib.sha256(b).hexdigest()
        require(20 < len(b) <= 1024*1024 and digest == r["sha256"] and digest not in hashes, "invalid or duplicate image bytes")
        hashes.add(digest)
        with Image.open(FOLDER / name) as im:
            require(im.format == "WEBP" and im.size == (r["width"],r["height"]), "image format or dimension mismatch")
            im.verify()
    require({x.name for x in FOLDER.iterdir()} == filenames, "unregistered review file")
    data = ROOT / "src/data/catalog-review"
    for fn,field in (("photo-approvals.json","approved"),("photo-candidates.json","candidates"),("family-photo-candidates.json","candidates"),("family-photo-library.json","entries")):
        require(not hashes.intersection(x["sha256"] for x in read(data/fn)[field]), "review image already present in runtime library without promotion")
    print("Four durable review packshots verified; zero runtime promotions.")

if __name__ == "__main__":
    verify()
