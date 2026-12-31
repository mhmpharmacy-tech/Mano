#!/usr/bin/env python3
"""Read-only input check for an already extracted MANO Liara review bundle.

Usage: python3 scripts/verify-liara-review-inputs.py <full-checkout> <extracted-bundle>
This is a targeted prebuild dependency/hash check, not a build or provider test.
Do not pass a live application directory or extract an untrusted archive.
"""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import sys


def resolve_inside(root, rel):
    path = PurePosixPath(rel)
    if path.is_absolute() or ".." in path.parts or "\\" in rel:
        raise ValueError(f"Unsafe bundle path: {rel}")
    candidate = (root / path).resolve()
    if not candidate.is_relative_to(root):
        raise ValueError(f"Path resolves outside input root: {rel}")
    return candidate


def inventory(root):
    paths = {
        "package.json", "package-lock.json", "preview/index.html",
        "scripts/validate-published-product-photos.mjs",
        "scripts/prepare-mascot.mjs", "scripts/prepare-care-build.mjs",
        "app/src/main/res/drawable/img_mano_orbit_hero.png",
        "public/assets/images/img_mano_orbit_hero.png",
        "public/assets/images/img_mano_orbital_mascot.png",
        "docs/product-photo-review.json", "public/.well-known/assetlinks.json",
    }
    registry = "src/data/catalog-review/published-product-photos.json"
    paths.add(registry)
    for row in json.loads(resolve_inside(root, registry).read_text(encoding="utf-8"))["entries"]:
        manifest = row.get("sourceManifest")
        if not isinstance(manifest, str) or not re.fullmatch(r"[a-zA-Z0-9._-]+[.]json", manifest):
            continue
        rel = f"src/data/catalog-review/{manifest}"
        p = resolve_inside(root, rel)
        if p.is_file():
            paths.add(rel)
            source = json.loads(p.read_text(encoding="utf-8")).get("sourceOriginalPath")
            if source:
                paths.add(source)
    validator = resolve_inside(root, "scripts/validate-published-product-photos.mjs")
    for rel in re.findall(r"""['"](docs/review/[^'"]+)['"]""", validator.read_text(encoding="utf-8")):
        if resolve_inside(root, rel).is_file():
            paths.add(rel)
            # Archive photo literals select a sibling manifest dynamically in the
            # published-photo validator. Preserve the manifest, not the whole review tree.
            archive = PurePosixPath(rel)
            if archive.parts[:3] == ("docs", "review", "packshots") and len(archive.parts) == 5:
                manifest = str(archive.with_name("manifest.json"))
                if resolve_inside(root, manifest).is_file():
                    paths.add(manifest)
    for folder in ("20261215-owner-selected-ten", "20261215-owner-nine-originals", "20261215-owner-cetadin-eight-originals"):
        base = f"docs/review/packshots/{folder}"
        rel = f"{base}/manifest.json"
        paths.add(rel)
        manifest = json.loads(resolve_inside(root, rel).read_text(encoding="utf-8"))
        for row in manifest.get("entries", []) + manifest.get("publishedSelections", []):
            path = row.get("file")
            if not isinstance(path, str) or not re.fullmatch(r"[a-zA-Z0-9._-]+", path):
                raise ValueError(f"Invalid archive source path in {rel}")
            original = f"{base}/{path}"
            if resolve_inside(root, original).is_file():
                paths.add(original)
    # The current residual-photo validator reads these files dynamically.
    residual_folder = "docs/review/packshots/20261220-owner-authorized-residual-photos"
    residual_path = f"{residual_folder}/manifest.json"
    if residual_path in paths:
        residual = json.loads(resolve_inside(root, residual_path).read_text(encoding="utf-8"))
        for row in residual["entries"]:
            for field in ("originalFile", "file"):
                name = row[field]
                if not isinstance(name, str) or not re.fullmatch(r"[a-zA-Z0-9_-]+[.](?:jpg|jpeg|png|webp)", name):
                    raise ValueError(f"Invalid reviewed photo filename in {residual_path}")
                paths.add(f"{residual_folder}/{name}")
        for row in residual["retiredPublicAssets"]:
            for field in ("archiveSource", "archiveDisplay"):
                archive = row[field]
                allowed = re.escape(residual_folder) + r"/retired-public/(?:family-representatives|related-form-references|normalized-display)/[a-f0-9]{64}[.]webp"
                if not isinstance(archive, str) or not re.fullmatch(allowed, archive):
                    raise ValueError(f"Invalid retired photo archive path in {residual_path}")
                paths.add(archive)
    # Pin only the three dynamic source inputs consumed by the Jaber validator.
    jaber_path = "docs/review/catalog-photo-discovery/20261220-jaber-250-owner-approved-reconstruction.json"
    if jaber_path in paths:
        jaber = json.loads(resolve_inside(root, jaber_path).read_text(encoding="utf-8"))
        folder = "docs/review/assets/kephalex-jaber-250-reconstruction"
        for field, name in (("original", "source-original-watermarked.jpeg"),
                            ("generatedOriginal", "generated-original.png"),
                            ("normalized", "normalized-candidate.webp")):
            expected = f"{folder}/{name}"
            if jaber.get(field) != expected:
                raise ValueError(f"Unexpected {field} path in {jaber_path}")
            paths.add(expected)
    # Only the three published domestic entries are consumed by the validator.
    # Do not stage the unrelated foreignReference or the entire review folder.
    four_path = "docs/review/catalog-photo-discovery/20261220-owner-four-packshots.json"
    if four_path in paths:
        four = json.loads(resolve_inside(root, four_path).read_text(encoding="utf-8"))
        folder = "docs/review/assets/20261220-owner-four-packshots"
        allowed = {"tehranchemie": ("family:coamoxiclav-tehranchemie-125", "png"),
                   "kowsar": ("family:cephalexin-kowsar-250", "jpeg"),
                   "loghman": ("family:cephalexin-loghman-250", "webp")}
        seen = set()
        for row in four["entries"]:
            slug = row.get("slug")
            if slug not in allowed or slug in seen or row.get("productKey") != allowed[slug][0]:
                raise ValueError(f"Unexpected or duplicate entry in {four_path}")
            seen.add(slug)
            for field, name in (
                ("sourceOriginal", f"{slug}-source.{allowed[slug][1]}"),
                ("generatedOriginal", f"{slug}-generated.png"),
                ("normalized", f"{slug}-normalized.webp"),
            ):
                expected = f"{folder}/{name}"
                if row.get(field) != expected:
                    raise ValueError(f"Unexpected {field} path in {four_path}")
                paths.add(expected)
        if seen != set(allowed):
            raise ValueError(f"Missing published entry in {four_path}")
    flubaan_path = "docs/review/catalog-photo-discovery/20261221-flubaan-30-photo.json"
    if flubaan_path in paths:
        flubaan = json.loads(resolve_inside(root, flubaan_path).read_text(encoding="utf-8"))
        expected = "docs/review/source-originals/20261221-flubaan/1c1031b93cb416133c14aca1aadc93c1277851c3da37db1542a7f42ab096b888.webp"
        if flubaan.get("sourceOriginal") != expected:
            raise ValueError(f"Unexpected sourceOriginal path in {flubaan_path}")
        paths.add(expected)
    # The public Atlas imports this exact JSON from two production modules.
    atlas_provenance = (
        "docs/review/catalog-photo-discovery/20261221-pediatric-shelf-photo-provenance.json",
        "docs/review/catalog-photo-discovery/20261222-public-market-photo-provenance.json",
    )
    for consumer in ("src/domain/atlasOwnerPackageIntake.ts", "src/domain/publicAtlasProduct.ts"):
        module = resolve_inside(root, consumer)
        if not module.is_file():
            continue
        source = module.read_text(encoding="utf-8")
        for manifest in atlas_provenance:
            if f'"../../{manifest}"' in source or f"'../../{manifest}'" in source:
                paths.add(manifest)
    # The current validator resolves these reviewed sources dynamically. Pin
    # only the exact current release inputs, never entire review archives.
    if "docs/review/catalog-photo-discovery/20261222-owner-amoxicillin-250-photo.json" in paths:
        paths.update({
            "docs/review/source-originals/20261222-amoxicillin/IMG_6711.webp",
            "docs/review/source-originals/20261222-amoxicillin/IMG_6709.jpeg",
            "docs/review/source-originals/20261222-amoxicillin/IMG_6708.webp",
            "docs/review/visual-derivatives/20261222-amoxicillin/amorax-dana-125.webp",
            "docs/review/source-originals/20261222-amoxicillin/IMG_6710.webp",
            "docs/review/visual-derivatives/20261222-amoxicillin/iramox-bd-200-review.webp",
            "docs/review/source-originals/20261222-amoxicillin/IMG_6707.jpeg",
            "docs/review/visual-derivatives/20261222-amoxicillin/iramox-bd-400-review.webp",
            "docs/review/catalog-photo-discovery/20261222-owner-actolukast-4-granules.json",
            "docs/review/source-originals/20261222-actolukast-4/IMG_6626.webp",
            "docs/review/catalog-photo-discovery/20261222-owner-mucolin-8-photo.json",
            "docs/review/source-originals/20261222-mucolin/owner-IMG_6651.jpeg",
            "docs/review/source-originals/20261222-image-corrections/ff50d5e29c7e4679cb498167d387b5ba85b7f5e7877868e038f963d28be35dd9.webp",
            "docs/review/source-originals/20261222-image-corrections/c7bfa971efb0632f57ecddadf7abb7848dcb67cdf43b8db681f4fadb734c553e.jpg",
            "docs/review/source-originals/20261222-image-corrections/804e5991a82c964164c31ef2a59d74c10137164889fc3b023b1ddc72e67d78c3.jpg",
            "docs/review/assets/picodrop-nona-30-representative/source.jpg",
        })
    # The supplement atlas imports this exact receipt at build time.
    atopix = "docs/review/catalog-photo-discovery/20261224-atopic-irox-intake.json"
    supplement = resolve_inside(root, "src/domain/supplementPublishedVisual.ts")
    if supplement.is_file() and (f'"../../{atopix}"' in supplement.read_text(encoding="utf-8")
                                 or f"'../../{atopix}'" in supplement.read_text(encoding="utf-8")):
        paths.add(atopix)
    return sorted(paths)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def verify(checkout, bundle):
    checkout, bundle = checkout.resolve(), bundle.resolve()
    if not checkout.is_dir() or not bundle.is_dir() or checkout == bundle:
        raise ValueError("Provide two different directories: checkout and extracted candidate")
    paths = inventory(checkout)
    missing, mismatched = [], []
    for rel in paths:
        expected = resolve_inside(checkout, rel)
        candidate = resolve_inside(bundle, rel)
        if not expected.is_file():
            raise ValueError(f"Baseline lacks a required input: {rel}")
        if not candidate.is_file():
            missing.append(rel)
        elif digest(expected) != digest(candidate):
            mismatched.append(rel)
    return {"scope": "targeted_prebuild_input_parity_only",
            "checkedPaths": len(paths), "missing": missing, "mismatched": mismatched,
            "ok": not (missing or mismatched), "providerVerified": False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path)
    parser.add_argument("extracted_bundle", type=Path)
    inputs = parser.parse_args()
    try:
        report = verify(inputs.checkout, inputs.extracted_bundle)
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"Invalid verification inputs: {error}", file=sys.stderr)
        return 2
    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
