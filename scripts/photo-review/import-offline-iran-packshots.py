#!/usr/bin/env python3
"""Validate and optionally stage an offline review-only package in a disposable checkout.

This never approves a photo, modifies clinical/catalog identity, downloads content,
commits binary files, or changes a production build.
"""
import argparse
import hashlib
import json
import re
import tempfile
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
from io import BytesIO
from PIL import Image

SAFE = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
SHA = re.compile(r"^[0-9a-f]{64}$")
MAX_IMAGE = 1024 * 1024
MAX_TOTAL = 25 * MAX_IMAGE
MANIFEST = "family-photo-candidates.json"
SPECIAL = re.compile(r"فورت|پلاس|گات|forte|plus|\bgut\b|retard|آهسته|extended", re.IGNORECASE)

def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))

def require(ok, reason):
    if not ok:
        raise ValueError(reason)

def https(url):
    try:
        u = urlsplit(url)
        return u.scheme == "https" and bool(u.hostname) and not u.username and not u.password
    except (ValueError, TypeError):
        return False

def medicine_identity(product):
    ident = product.get("reportedIdentity") or {}
    return tuple(ident.get(k) for k in ("active", "form", "strength"))

def conflict_keys(root):
    registry = read_json(root / "src/data/clinical-rules/catalog-storage-brand-review.json")
    unified = read_json(root / "src/data/clinical-rules/unified-product-review.json")
    rows = unified.get("items")
    require(isinstance(rows, list) and bool(rows), "unavailable unified catalog")
    keys = {p["key"] for p in rows}
    require(len(keys) == len(rows), "duplicate unified key")
    conflicts = registry.get("identityConflicts")
    require(registry.get("schemaVersion") == 1 and registry.get("mode") == "review_only" and isinstance(conflicts, list) and bool(conflicts), "unavailable identity conflict registry")
    blocked = set()
    for c in conflicts:
        key = c.get("key")
        refs = c.get("sources")
        require(key in keys and key not in blocked and c.get("status") == "unresolved" and c.get("clinicalApproved") is False and isinstance(c.get("reason"), str) and c["reason"].strip() and isinstance(refs, list) and bool(refs) and all(https(s) for s in refs), "invalid identity conflict registry")
        blocked.add(key)
    blocked.update(p["key"] for p in rows if p.get("sourceStatus") == "conflict")
    return blocked

def validate(root, archive):
    root = Path(root)
    data = root / "src/data/catalog-review"
    catalog = read_json(root / "src/data/clinical-rules/family-care-intake.json")
    queue = read_json(root / "docs/review/iran-packshot-priority-20261204.json")
    products = {p["id"]: p for p in catalog["products"]}
    require(len(products) == len(catalog["products"]), "duplicate product ID")
    references = {p["productKey"]: p for p in queue["items"]}
    require(len(references) == len(queue["items"]), "duplicate priority reference")
    conflicts = conflict_keys(root)
    existing = read_json(data / MANIFEST)
    require(existing.get("schemaVersion") == 1 and existing.get("status") == "visual_review_only", "invalid existing candidate registry")
    require(not existing["candidates"] and not (data / "family-candidate-photos").exists(), "refusing to overwrite existing candidates")
    blocked = {p["sha256"] for p in read_json(data / "photo-exclusions.json")["blocked"]}
    hashes = set(blocked)
    for fn, key in (("photo-approvals.json", "approved"), ("photo-candidates.json", "candidates"), ("family-photo-library.json", "entries")):
        hashes.update(p["sha256"] for p in read_json(data / fn)[key])
    staged, groups, names = {}, {}, set()
    with ZipFile(archive) as z:
        infos = z.infolist()
        require(len(infos) <= 101 and sum(x.file_size for x in infos) <= MAX_TOTAL, "archive too large")
        require(len({x.filename for x in infos}) == len(infos), "duplicate ZIP name")
        require(MANIFEST in z.namelist(), "missing manifest")
        m = json.loads(z.read(MANIFEST))
        require(m.get("schemaVersion") == 1 and m.get("status") == "visual_review_only", "invalid incoming manifest")
        records = m["candidates"]
        require(isinstance(records, list) and 0 < len(records) <= 99, "invalid candidate count")
        for r in records:
            pid, category = r["id"], r["category"]
            require(all(isinstance(x, str) and SAFE.fullmatch(x) for x in (pid, category)), "invalid candidate key")
            require(pid not in names, "duplicate candidate ID")
            names.add(pid)
            p = products.get(pid)
            require(p and p["category"] == category, "catalog identity mismatch")
            require(all(r.get(k) is False for k in ("photoApproved", "labelVerified", "clinicalApproved")), "approval flags must remain false")
            require(r.get("reusePermission") == "not_verified", "unexpected rights approval")
            require(r.get("imageOrigin") in ("real_photograph", "processed_photograph", "reference_reconstruction"), "unknown image origin")
            ref = references.get("family:" + pid)
            require(ref and ref.get("referenceImageInspected") is True, "reference not visually screened")
            evidence = ref["visualEvidence"]
            require(https(r.get("sourceImageUrl")) and r["sourceImageUrl"] == evidence["imageUrl"], "source image mismatch")
            require(https(r.get("sourcePageUrl")) and r["sourcePageUrl"] in ref["referenceCandidates"], "source page mismatch")
            require(isinstance(r.get("sourceSha256"), str) and SHA.fullmatch(r["sourceSha256"]) and r["sourceSha256"] not in blocked, "invalid source checksum")
            require(evidence.get("originalAcquired") is True and evidence.get("originalVisuallyInspected") is True and isinstance(evidence.get("originalSha256"), str) and SHA.fullmatch(evidence["originalSha256"]), "original bytes and reviewed checksum required")
            require(r["sourceSha256"] == evidence["originalSha256"], "source checksum does not match acquired original")
            require(isinstance(r.get("sha256"), str) and SHA.fullmatch(r["sha256"]), "invalid checksum")
            if r["imageOrigin"] == "real_photograph":
                require(r["sha256"] == r["sourceSha256"], "unchanged photograph must match original bytes")
            if r["imageOrigin"] == "reference_reconstruction":
                require(r.get("labelTextNotForClinicalUse") is True and r["sha256"] != r["sourceSha256"], "reconstruction must differ from original and explicitly prohibit label use")
            if r["imageOrigin"] == "processed_photograph":
                ops = r.get("processingOperations")
                require(isinstance(ops, list) and bool(ops) and all(x in ("crop", "format_conversion", "resize", "background_removal", "lighting_normalization") for x in ops), "invalid processing")
            rel = f"family-candidate-photos/{category}/{pid}.webp"
            info = z.getinfo(rel)
            require(20 < info.file_size <= MAX_IMAGE, "invalid file size")
            content = z.read(info)
            digest = hashlib.sha256(content).hexdigest()
            require(digest == r["sha256"] and digest not in hashes, "wrong, duplicate or excluded photo hash")
            hashes.add(digest)
            with Image.open(BytesIO(content)) as image:
                require(image.format == "WEBP" and image.size == (r["width"], r["height"]) and 100 <= image.width <= 2048 and 100 <= image.height <= 2048, "invalid image dimensions or format")
                image.verify()
            staged[rel] = content
            if category == "medicine":
                group = medicine_identity(p)
                require(all(isinstance(k, str) and k.strip() for k in group), "medicine identity incomplete")
                # The current offline manifest automatically maps all equal formulation rows.
                # Until a reviewed explicit-single-product manifest is available, reject any
                # candidate whose automatic representative would cross a known boundary.
                members = [q for q in products.values() if q["category"] == "medicine" and medicine_identity(q) == group]
                require(all("family:" + q["id"] not in conflicts for q in members), "identity conflict in medicine representative group")
                require(len(members) == 1 or not any(SPECIAL.search(q["name"]) for q in members), "special formulation cannot share representative")
                require(group not in groups, "duplicate medicine representative")
                groups[group] = {"id": pid, "name": p["name"]}
        expected = {}
        for p in products.values():
            if p["category"] == "medicine":
                ident = p.get("reportedIdentity") or {}
                group = tuple(ident.get(k) for k in ("active", "form", "strength"))
                if group in groups:
                    expected[p["id"]] = groups[group]
        require(m.get("representatives", {}) == expected, "representative mapping does not match exact active/form/strength")
        require(set(z.namelist()) == set(staged) | {MANIFEST, "README.txt"}, "unexpected archive member")
    return m, staged

def stage(root, archive, write=False):
    root = Path(root)
    manifest, staged = validate(root, archive)
    if write:
        data = root / "src/data/catalog-review"
        with tempfile.TemporaryDirectory(dir=data) as tmp:
            tmp = Path(tmp)
            for rel, content in staged.items():
                path = tmp / rel
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(content)
            (tmp / MANIFEST).write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            (tmp / "family-candidate-photos").rename(data / "family-candidate-photos")
            (tmp / MANIFEST).replace(data / MANIFEST)
    return len(staged)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("archive", type=Path)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--stage-local-review", action="store_true")
    args = parser.parse_args()
    count = stage(args.root, args.archive, args.stage_local_review)
    print(f"{count} candidate files validated; staged locally: {args.stage_local_review}; approvals: 0")
