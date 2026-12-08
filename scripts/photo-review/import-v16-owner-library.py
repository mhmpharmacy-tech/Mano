"""Verify the owner-reviewed V16 archive and stage only private review images.

Usage: python scripts/photo-review/import-v16-owner-library.py ARCHIVE --output /private/path
Without --output, validate only. No runtime, clinical or publication approval.
"""
import argparse
import hashlib
import io
import json
import re
import shutil
import tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PIN = "e97ba0281ea7384680d9a240c7e2bb88f03fa53387663a32910fd8e204ce22e5"
HOLDS = {"base:aptamil-pepti-1", "family:zist-wellgut-one-15"}
ACCEPTED = {"private_previously_reviewed", "owner_visual_approved_private",
            "owner_visual_approved_private_resolution_limitation_retained",
            "private_review_accepted"}
FLAGS = ("finalImageApproved", "labelVerified", "clinicalApproved", "productionDisplayAllowed")

def require(condition, message):
    if not condition:
        raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def hygiene_keys():
    mapping = json.loads((ROOT / "docs/review/catalog-photo-discovery/20261207-v8-hygiene-exact-mapping.json").read_text(encoding="utf-8"))
    web = (ROOT / "src/data/iranianPediatricHygieneExtended.ts").read_text(encoding="utf-8")
    android = (ROOT / "app/src/main/java/com/example/ui/components/PediatricHygieneExtendedCatalogData.kt").read_text(encoding="utf-8")
    return {r["productId"] for r in mapping["entries"]
            if r["productId"] == r["archiveKey"]
            and r["identityMapping"] in {"existing_exact_id", "new_exact_id"}
            and len(re.findall(r"\bid\s*:\s*['\"]" + re.escape(r["productId"]) + r"['\"]", web)) == 1
            and len(re.findall(r'\bid\s*=\s*"' + re.escape(r["productId"]) + '"', android)) == 1}

def canonical_key(row):
    # Exact archive-only alias: Protect Pouya, GMP, oral drops 15 mL.
    if (row["productKey"] == "base:gmp-protect-pouya-0"
            and row["normalizedSha256"] == "31cb3e27529246a0d995a80bf8633d15d9ec3489411e84e8184676ad200ce02b"):
        return "base:gmp-protect-pouya"
    return row["productKey"]

def verify(archive):
    require(sha(archive.read_bytes()) == PIN, "Wrong V16 archive digest")
    catalog = json.loads((ROOT / "src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))
    keys = {r["key"] for r in catalog["items"]} | hygiene_keys()
    scope = json.loads((ROOT / "src/data/clinical-rules/owner-catalog-scope-v71.json").read_text(encoding="utf-8"))
    excluded = set(scope["excludedKeys"])
    conflict_data = json.loads((ROOT / "src/data/clinical-rules/catalog-storage-brand-review.json").read_text(encoding="utf-8"))
    conflicts = {r["key"] for r in conflict_data["identityConflicts"] if r.get("status") != "resolved"}
    with ZipFile(archive) as z:
        require(len(z.namelist()) == len(set(z.namelist())), "Duplicate ZIP member")
        require(z.testzip() is None, "Corrupt ZIP")
        manifest = json.loads(z.read("manifest.json"))
        require(manifest["mode"] == "private_review_only" and manifest["productionDisplayAllowed"] is False, "Unsafe mode")
        rows = manifest["entries"]
        require(len(rows) == 233 and len({r["productKey"] for r in rows}) == 233, "Unexpected key count")
        require({r["productKey"] for r in rows if r["reviewDisposition"] == "hold_private_not_for_display"} == HOLDS, "Hold mismatch")
        result, held, hashes = [], [], set()
        reasons = {}
        mapped_keys = set()
        for row in rows:
            key = row["productKey"]
            member = row["normalizedFile"]
            prefix = "pending" if key in HOLDS else "png"
            require(re.fullmatch(prefix + r"/[0-9]{3}-[a-zA-Z0-9._-]+[.]png", member), "Unsafe path")
            data = z.read(member)
            digest = sha(data)
            require(digest == row["normalizedSha256"] and digest not in hashes, "Hash mismatch or duplicate")
            hashes.add(digest)
            with Image.open(io.BytesIO(data)) as im:
                require(im.format == "PNG" and im.size == (600, 600), "Unexpected image geometry")
                im.verify()
            require(all(row.get(flag) is False for flag in FLAGS), "Unexpected approval")
            if key in HOLDS:
                held.append(key)
                reasons[key] = "original_archive_hold"
                continue
            require(row["reviewDisposition"] in ACCEPTED, "Unknown review state")
            archive_key = key
            key = canonical_key(row)
            require(key not in mapped_keys, "Duplicate mapped identity: " + key)
            mapped_keys.add(key)
            reason = ("owner_excluded" if key in excluded or archive_key in excluded else
                      "missing_unified_key" if key not in keys else
                      "unresolved_identity_conflict" if key in conflicts or archive_key in conflicts else None)
            if reason:
                held.append(key)
                reasons[key] = reason
                continue
            result.append((dict(row, productKey=key, archiveProductKey=archive_key), data))
        require(len(result) + len(held) == 233, "Incomplete reconciliation")
        require(len(result) > 0, "No eligible records")
        return result, sorted(held), reasons

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    rows, holds, reasons = verify(args.archive)
    if args.output:
        target = args.output.resolve()
        require(not target.is_relative_to(ROOT), "Private output must be outside repository")
        require(not target.exists(), "Refusing to overwrite existing private directory")
        target.parent.mkdir(parents=True, exist_ok=True)
        stage = Path(tempfile.mkdtemp(prefix=".mano-v16-", dir=target.parent))
        try:
            entries = []
            for row, data in rows:
                filename = Path(row["normalizedFile"]).name
                (stage / filename).write_bytes(data)
                entries.append({"productKey": row["productKey"], "archiveProductKey": row["archiveProductKey"], "file": filename,
                                "sha256": row["normalizedSha256"], "width": 600, "height": 600,
                                "reviewDisposition": row["reviewDisposition"],
                                "technicalReviewFlags": row.get("technicalReviewFlags", []),
                                "photoApproved": False, "labelVerified": False,
                                "clinicalApproved": False, "runtimeImported": False,
                                "productionDisplayAllowed": False})
            (stage / "manifest.json").write_text(json.dumps({
                "mode": "private_review_only", "sourceArchiveSha256": PIN,
                "productionDisplayAllowed": False, "excludedHolds": holds, "holdReasons": reasons,
                "entries": entries}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            stage.rename(target)
        finally:
            if stage.exists():
                shutil.rmtree(stage)
    print(json.dumps({"privateReviewEligible": len(rows), "holds": holds, "holdReasons": reasons,
                      "productionDisplayAllowed": False, "staged": bool(args.output)}))

if __name__ == "__main__":
    main()
