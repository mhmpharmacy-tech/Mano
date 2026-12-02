"""Stage family candidate packshots for disposable internal review only."""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / "src/data/catalog-review"


def medicine_photo_key(product):
    """Exact reported identity only; never infer dose equivalence or share non-drug photos."""
    if product["category"] != "medicine":
        return None
    identity = product.get("reportedIdentity") or {}
    fields = tuple(identity.get(field) for field in ("active", "form", "strength"))
    if not all(isinstance(value, str) and value.strip() for value in fields):
        return None
    return fields


def stage(folder):
    folder = Path(folder).resolve()
    if folder == ROOT or ROOT in folder.parents:
        raise ValueError("expected external acquisition folder")
    registry = json.loads((ROOT / "src/data/clinical-rules/family-care-intake.json").read_text())
    products = {p["id"]: p for p in registry["products"]}
    report = json.loads((folder / "report.json").read_text())
    coverage = json.loads((folder / "coverage.json").read_text())
    if registry["mode"] != "review_only" or coverage["registryRevision"] != registry["revision"]:
        raise ValueError("source revision mismatch")
    ids = [r["id"] for r in report]
    if len(ids) != len(set(ids)) or set(ids) != {p["id"] for p in products.values() if p["photoReference"] is not None}:
        raise ValueError("report identity mismatch")
    manifest = DEST / "family-photo-candidates.json"
    output = DEST / "family-candidate-photos"
    if output.exists() or json.loads(manifest.read_text())["candidates"]:
        raise ValueError("refusing to overwrite staged assets")
    legacy = json.loads((DEST / "photo-candidates.json").read_text())["candidates"]
    approved = json.loads((DEST / "photo-approvals.json").read_text())["approved"]
    hashes = {r["sha256"] for r in legacy + approved}
    screen = json.loads((DEST / "family-photo-visual-screen.json").read_text())
    if screen["schemaVersion"] != 1 or screen["mode"] != "source_visual_screen_only":
        raise ValueError("visual screening manifest invalid")
    screened = {}
    for entry in screen["entries"]:
        pid = entry["id"]
        if pid in screened or pid not in products or entry["status"] != "single_product_packshot_candidate" or (products[pid].get("photoReference") or {}).get("image") != entry["image"]:
            raise ValueError("visual screening identity mismatch")
        screened[pid] = entry["image"]
    records = []
    staged = []
    selected_groups = {}
    representatives = {}
    rejected = []
    # Prefer manufacturer packshots, then stable product ID; only screened, valid bytes qualify.
    for row in sorted(report, key=lambda r: ((products[r["id"]].get("photoReference") or {}).get("type") != "manufacturer", r["id"])):
        if row["status"] != "candidate_unreviewed":
            rejected.append(dict(id=row["id"], reason=row["status"]))
            continue
        pid = row["id"]
        if screened.get(pid) != row["image"]:
            rejected.append(dict(id=pid, reason="visual_screen_required"))
            continue
        p = products[pid]
        category = p["category"]
        if not all(re.fullmatch(r"[a-z0-9][a-z0-9_-]*", s) for s in (pid, category)):
            raise ValueError("unsafe asset key")
        ref = p["photoReference"]
        if row["page"] != ref["page"] or row["image"] != ref["image"]:
            raise ValueError("reference mismatch")
        if row["photoApproval"] is not None or row["clinicalApproval"] is not None or row["reusePermission"] != "not_verified":
            raise ValueError("unexpected approval")
        data = (folder / (pid + ".webp")).read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if digest != row["sha256"] or data[:4] != b"RIFF" or data[8:12] != b"WEBP":
            raise ValueError("invalid candidate bytes")
        if len(data) > 1024 * 1024 or digest in hashes:
            rejected.append(dict(id=pid, reason="oversize" if len(data) > 1024 * 1024 else "duplicate_image"))
            continue
        group = medicine_photo_key(p)
        if group is not None and group in selected_groups:
            rejected.append(dict(id=pid, reason="shared_medicine_reference", representative=selected_groups[group]["id"]))
            continue
        if group is not None:
            selected_groups[group] = dict(id=pid, name=p["name"])
        hashes.add(digest)
        records.append(dict(category=category, id=pid, sha256=digest))
        staged.append((output / category / (pid + ".webp"), data))
    for p in products.values():
        group = medicine_photo_key(p)
        if group is not None and group in selected_groups:
            representatives[p["id"]] = selected_groups[group]
    for path, data in staged:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    manifest.write_text(json.dumps(dict(schemaVersion=1, status="visual_review_only", candidates=records, representatives=representatives), indent=2)+"\n", encoding="utf-8")
    summary = dict(registryRevision=registry["revision"], totalProducts=len(products),
                   references=len(report), staged=len(records), rejected=len(rejected),
                   missingReference=len(products)-len(report), approved=0,
                   rejectedItems=rejected)
    if summary["staged"] + summary["rejected"] != summary["references"]:
        raise ValueError("staging totals do not reconcile")
    (folder / "staging-summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print("Staged family candidates:", len(records), "; approved: 0")
    return summary


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("usage: stage-family-packshots.py /private/acquisition-folder")
    stage(sys.argv[1])
