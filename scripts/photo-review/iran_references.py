"""Check the 80-group review and optionally install only the pinned private images."""
import argparse
import hashlib
import io
import json
import re
import runpy
import shutil
import subprocess
import tempfile
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
REPORTS = ROOT / "docs/review/catalog-photo-discovery"
REVIEW = ROOT / "src/data/catalog-review"
FOLDER = Path("docs/review/packshots/20261212-iranprivate")
MODE = "private_iran_reference_review_only"
FLAGS = dict.fromkeys(("photoApproved", "labelVerified", "clinicalApproved",
                       "runtimeImported", "productionDisplayAllowed"), False)
RECALL = "family:alfamino-400-recall-review"
DISPOSITIONS = {"private_reference", "recall_hold", "identity_conflict", "verification_hold",
                "rejected", "source_required"}
MAX_BYTES = 8 * 1024 * 1024
inventory = runpy.run_path(str(Path(__file__).with_name("build-complete-image-queue.py")))
read, require = inventory["read"], inventory["require"]


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def describe(raw):
    require(0 < len(raw) <= MAX_BYTES, "image size limit")
    with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"]) as im:
        w, h = im.size
        require(250 <= min(w, h) <= max(w, h) <= 4096 and getattr(im, "n_frames", 1) == 1,
                "unsupported image geometry or animation")
        im.load()
        ext = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}[im.format]
        digest = sha(raw)
        pixels = sha(f"{w}x{h}:".encode() + im.convert("RGBA").tobytes())
        return dict(sha256=digest, width=w, height=h, file=f"{digest}.{ext}"), pixels


def closed(record):
    return all(record.get(key) is False for key in FLAGS) and "representativeFor" not in record


def validate_review(report, pins, queue):
    targets = read(REPORTS / "20261212-active-private-gap-targets.json")["groupRepresentativeKeys"]
    # The frozen 80-group review predates a subsequent owner scope exclusion.
    # Preserve the historical record without restoring an excluded catalog item.
    by_key = {m["key"]: u for u in queue["units"] for m in u["members"]}
    owner_excluded = set(read(ROOT / "src/data/clinical-rules/owner-catalog-scope-v71.json")["excludedKeys"])
    historical_excluded = owner_excluded.intersection(targets)
    historical_decisions = {"family:tobradex-reza-5": "source_required", "base:nan-al110": "identity_conflict",
                            "family:famotidine-shayegan": "source_required",
                            "family:flutizox-jaber-mdi-50": "verification_hold",
                            "family:carbomer-sina-gel-10": "source_required",
                            "family:picolaxin-behsa-15": "verification_hold",
                            "family:oseltamivir-mahhakim-60": "source_required",
                            "family:salbutamol-daroupakhsh-120": "verification_hold"}
    require(historical_excluded == set(historical_decisions), "unexpected historical scope drift")
    rows = report["rows"]
    require(report["schemaVersion"] == pins["schemaVersion"] == 1 and closed(report), "review gates")
    require(len(set(targets)) == len(rows) == 80 and [r["targetKey"] for r in rows] == targets,
            "missing, extra or reordered review group")
    require(len({tuple(by_key[k]["group"]) for k in targets}) == 80, "duplicate group")
    require(report["counts"] == Counter(r["decision"] for r in rows), "inconsistent review totals")
    rules = ROOT / "src/data/clinical-rules"
    conflicts = {r["key"] for r in read(rules / "catalog-storage-brand-review.json")["identityConflicts"]
                 if r["status"] == "unresolved"}
    conflicts.update(r["key"] for r in read(rules / "unified-product-review.json")["items"]
                     if r["sourceStatus"] == "conflict")
    blocked = {r["sha256"] for r in read(REVIEW / "photo-exclusions.json")["blocked"]}
    blocked.update(r["historicalSha256"] for r in
                   read(REPORTS / "20261211-watermark-quarantine-path-consistency.json")["findings"])
    seen_pixels, selected = set(), []
    for r in rows:
        key, status = r["targetKey"], r["decision"]
        active = set(by_key[key]["activeReviewKeys"])
        require(status in DISPOSITIONS and closed(r) and r["reason"].strip(), f"invalid review: {key}")
        if key in historical_excluded:
            historical_members = {
                "family:picolaxin-behsa-15": ["family:picodrop-nona-15", "family:picolaxin-behsa-15"],
                "family:salbutamol-daroupakhsh-120": ["family:salbudic-caspian-120", "family:salbutamol-daroupakhsh-120", "family:salbutamol-emad-120", "family:salbutamol-kharazmi-120"],
            }.get(key, [key])
            require(key not in active and status == historical_decisions[key] and r["group"] == by_key[key]["group"]
                    and key in r["activeKeys"] and len(set(r["activeKeys"])) == len(r["activeKeys"])
                    and set(r["activeKeys"]) == set(historical_members) and r["productKey"] == key
                    and all(p["productKey"] in r["activeKeys"] for p in r["probes"])
                    and not any(k in r for k in ("sourceImage", "sourcePage", "sha256", "file", "pixelSha256")),
                    "excluded historical reference must not supply image bytes")
            continue
        require(r["productKey"] in active and all(p["productKey"] in active for p in r["probes"]),
                f"outside active group: {key}")
        require((status == "recall_hold") == (key == RECALL), "recall decision")
        if key == RECALL:
            require(not r["probes"] and not any(k in r for k in ("sourceImage", "sourcePage", "sha256")),
                    "recall must remain isolated")
        require((status == "identity_conflict") == (r["productKey"] in conflicts), f"conflict: {key}")
        if status != "private_reference":
            continue
        require(all(urlsplit(r[k]).scheme == "https" and urlsplit(r[k]).hostname
                    for k in ("sourceImage", "sourcePage")), "missing provenance")
        digest, pixel = r["sha256"], r["pixelSha256"]
        require(all(re.fullmatch("[a-f0-9]{64}", value) for value in (digest, pixel)) and
                digest not in blocked and pixel not in seen_pixels, "blocked or duplicate image")
        require(re.fullmatch(digest + r"\.(jpg|png|webp)", r["file"]) and
                all(type(r[k]) is int and 250 <= r[k] <= 4096 for k in ("width", "height")),
                "bad pin geometry or file")
        blocked.add(digest)
        seen_pixels.add(pixel)
        selected.append({k: r[k] for k in ("productKey", "sha256", "width", "height", "file")})
    require(pins["entries"] == selected, "review and pins differ")
    return selected


def manifest(pins):
    return dict(schemaVersion=1, mode=MODE, **FLAGS,
                entries=[dict(**p, origin="iran_package_reference", **FLAGS) for p in pins])


def check_archive(path, pins, pixels):
    """No extraction of ZIP paths or use of archive-provided identity metadata."""
    expected = {"manifest.json", *(p["file"] for p in pins)}
    with ZipFile(path) as z:
        require(len(z.namelist()) == len(expected) and set(z.namelist()) == expected,
                "unexpected archive layout")
        require(z.getinfo("manifest.json").file_size <= 256 * 1024 and
                json.loads(z.read("manifest.json")) == manifest(pins), "manifest mismatch")
        for p in pins:
            name = p["file"]
            require(z.getinfo(name).file_size <= MAX_BYTES, "oversized asset")
            raw = z.read(name)
            require(sha(raw) == p["sha256"], "changed image")
            info, pixel = describe(raw)
            require(dict(productKey=p["productKey"], **info) == p and pixels[p["sha256"]] == pixel,
                    "decoded image mismatch")
            yield name, raw


def stage(archive, pins, pixels, queue):
    dest = ROOT / FOLDER
    require(not dest.exists() and not dest.is_symlink() and dest.parent.resolve() == dest.parent,
            "unsafe or existing destination")
    require(not subprocess.check_output(["git", "ls-files", "--", str(FOLDER)], cwd=ROOT)
            and subprocess.run(["git", "check-ignore", "-q", str(FOLDER / "manifest.json")],
                               cwd=ROOT).returncode == 0, "destination must be ignored")
    # The entire group is checked, including other package sizes of the same formulation.
    occupied = {k for u in queue["units"] if u["activeStatus"] in
                {"approved_asset", "exact_review_asset", "candidate_asset", "archived_reference"}
                for k in u["activeReviewKeys"]}
    require(not occupied.intersection(p["productKey"] for p in pins), "existing reference in group")
    existing = set()
    for root in (REVIEW, dest.parent, ROOT / "public/assets/images/products"):
        for path in root.rglob("*"):
            if path.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
                with Image.open(path) as im:
                    existing.add(sha(f"{im.width}x{im.height}:".encode() + im.convert("RGBA").tobytes()))
    require(not existing.intersection(pixels.values()), "image duplicates an existing reference")
    gitdir = subprocess.check_output(["git", "rev-parse", "--absolute-git-dir"], cwd=ROOT, text=True).strip()
    tmp = Path(tempfile.mkdtemp(prefix="iran-review-", dir=gitdir))
    try:
        for name, raw in check_archive(archive, pins, pixels):
            (tmp / name).write_bytes(raw)
        (tmp / "manifest.json").write_text(json.dumps(manifest(pins), indent=2) + "\n")
        require(not dest.exists() and not dest.is_symlink(), "destination appeared")
        tmp.rename(dest)
    finally:
        if tmp.exists():
            shutil.rmtree(tmp)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path, nargs="?")
    p.add_argument("--stage-local", action="store_true")
    args = p.parse_args()
    if args.stage_local and not args.archive:
        p.error("--stage-local requires the private archive")
    report = read(REPORTS / "20261212-iran-package-review.json")
    queue = inventory["build"]()
    pins = validate_review(report, read(REVIEW / "iran-packshot-pins.json"), queue)
    pixels = {r["sha256"]: r["pixelSha256"] for r in report["rows"] if r["decision"] == "private_reference"}
    if args.archive:
        require(args.archive.stat().st_size <= MAX_BYTES * len(pins) + 512 * 1024 and
                sha(args.archive.read_bytes()) == report["archiveSha256"], "private ZIP checksum")
        if args.stage_local:
            stage(args.archive, pins, pixels, queue)
        else:
            for _ in check_archive(args.archive, pins, pixels):
                pass
    print(json.dumps(dict(counts=report["counts"], verifiedImages=len(pins) if args.archive else 0,
                          staged=args.stage_local, **FLAGS), indent=2))


if __name__ == "__main__":
    main()
