"""Report actual priority-packshot coverage from repository bytes, not old status labels."""
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FLAGS = ("photoApproved", "labelVerified", "clinicalApproved", "runtimeImported")

def read(path):
    return json.loads(path.read_text(encoding="utf-8"))

def require(ok, message):
    if not ok:
        raise ValueError(message)

def verified_bytes(path, entry):
    require(path.is_file() and not path.is_symlink(), f"missing or unsafe asset: {path}")
    require(0 < path.stat().st_size <= 12_000_000, f"invalid asset size: {path}")
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    require(digest == entry["sha256"], f"hash mismatch: {path}")
    with Image.open(path) as im:
        # Historical source manifests may omit both dimensions. Verify actual
        # decoded dimensions, but never imply a missing recorded size was matched.
        has_width, has_height = "width" in entry, "height" in entry
        require(has_width == has_height, f"incomplete dimension metadata: {path}")
        require(im.width > 0 and im.height > 0 and im.width * im.height <= 40_000_000, f"invalid image dimensions: {path}")
        if has_width:
            require(im.size == (entry["width"], entry["height"]), f"dimension mismatch: {path}")
        im.verify()
    return digest

def report(root=ROOT):
    review = root / "docs/review"
    priority = read(review/"iran-packshot-priority-20261204.json")["items"]
    keys = [r["productKey"] for r in priority]
    require(len(keys) == 22 and len(set(keys)) == 22, "priority denominator changed; review explicitly")
    rows = {k: {"productKey":k, "preservedReferences":[], "reviewDisplay":False,
                "externalReconstructionRecorded":False, "reconstructionInRepository":False} for k in keys}
    seen = {}
    catalog = read(root/"src/data/clinical-rules/unified-product-review.json")["items"]
    catalog = {r["key"]:r for r in catalog}
    require(set(keys) <= set(catalog), "missing priority catalog record")
    for manifest_path in sorted((review/"packshots").glob("*/manifest.json")):
        m = read(manifest_path)
        require(m["schemaVersion"] == 1, "unsupported source manifest")
        if manifest_path.parent.name == "20261221-pediatric-acetaminophen-reconstructions":
            # These are separately published illustrations, not approved original
            # photographs. Verify each layer without counting it as an original.
            for r in m["entries"]:
                require(r.get("origin") == "reference_reconstruction"
                        and r.get("clinicalApproval") is False
                        and r.get("labelTextVerified") is False, "invalid reconstruction scope")
                for field in ("source", "generated", "display"):
                    relative = Path(r[field])
                    expected = Path("public/assets/images/products") if field == "display" else manifest_path.parent.relative_to(root)
                    require(relative.parent == expected, "reconstruction path mismatch")
                    verified_bytes(root / relative, {"sha256": r[field + "Sha256"]})
            continue
        for r in m["entries"]:
            key = r["productKey"]
            if key not in rows:
                continue
            require(Path(r["file"]).name == r["file"], "unsafe reference filename")
            require(all(r.get(f) is False for f in FLAGS), "source evidence cannot assert approval")
            path = manifest_path.parent/r["file"]
            digest = verified_bytes(path,r)
            # Several owner archives intentionally preserve the same bytes for the
            # same product. Count the digest once; reject cross-product reuse.
            require(digest not in seen or seen[digest] == key, f"cross-product duplicate reference: {path}")
            seen[digest] = key
            rows[key]["preservedReferences"].append({"path":str(path.relative_to(root)), "sha256":digest, "mode":m.get("mode","legacy_manifest_mode_not_recorded"), "recordedDimensionsPresent":"width" in r and "height" in r})
    handoff = read(review/"nan-reconstruction-local-handoff-20261206.json")["recoveredLocalArchiveV2"]
    require(all(handoff.get(f) is False for f in FLAGS), "external drafts cannot assert approval")
    draft_path = review/"reconstructed-packshots/20261206-nan"
    for r in handoff["entries"]:
        key = r["productKey"]
        require(key in rows and Path(r["file"]).name == r["file"], "invalid draft scope")
        require(not rows[key]["externalReconstructionRecorded"], "duplicate draft key")
        rows[key]["externalReconstructionRecorded"] = True
        if (draft_path/r["file"]).exists():
            verified_bytes(draft_path/r["file"], r)
            rows[key]["reconstructionInRepository"] = True
    data = root/"src/data/catalog-review"
    exact = read(data/"family-reference-photos.json")
    require(exact["status"] == "exact_product_reference_review_only", "unexpected reference display mode")
    display_ids = set()
    for r in exact["entries"]:
        key = "family:"+r["id"]
        require(key not in display_ids, "duplicate exact review display")
        display_ids.add(key)
        if key not in rows:
            continue
        require(r["scope"] == "exact_product_reference_only" and all(r.get(f) is False for f in FLAGS[:3]), "invalid review display approval")
        require(r["category"] == catalog[key]["group"] and seen.get(r["sha256"]) == key, "display maps to wrong source")
        path = data/"family-reference-photos"/r["category"]/(r["id"]+".webp")
        require(path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == r["sha256"], "review display bytes missing or changed")
        rows[key]["reviewDisplay"] = True
    for key,r in rows.items():
        p = catalog[key]
        r["photoApproved"] = p["photoApproved"] is True
        r["labelVerified"] = p["labelVerified"] is True
        r["clinicalApproved"] = p["clinicalApproved"] is True
    values = list(rows.values())
    counts = dict(priorityProducts=len(values),
        productsWithPreservedReferences=sum(bool(r["preservedReferences"]) for r in values),
        preservedReferenceFiles=len(seen),
        exactReviewDisplayProducts=sum(r["reviewDisplay"] for r in values),
        externalReconstructionRecords=sum(r["externalReconstructionRecorded"] for r in values),
        reconstructionFilesInRepository=sum(r["reconstructionInRepository"] for r in values),
        withoutPreservedReferenceOrRecordedDraft=sum(not r["preservedReferences"] and not r["externalReconstructionRecorded"] for r in values),
        photoApprovedProducts=sum(r["photoApproved"] for r in values),
        labelVerifiedProducts=sum(r["labelVerified"] for r in values),
        clinicalApprovedProducts=sum(r["clinicalApproved"] for r in values))
    return {"schemaVersion":1,"scope":"22 priority products; external drafts are metadata only, not verified remote bytes","counts":counts,"items":values}

if __name__ == "__main__":
    print(json.dumps(report(),ensure_ascii=False,indent=2))
