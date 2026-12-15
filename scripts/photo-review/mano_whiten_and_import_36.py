#!/usr/bin/env python3
"""
MANO Kid — White-background standardization & import pipeline for the final 36 remaining units.

Usage:
  1. Dry-run (inspect matches without modifying the repo):
       python3 mano_whiten_and_import_36.py --input ./raw-36-images --repo .

  2. Apply (whiten backgrounds to #FFFFFF, convert to static WebP, write archive + manifest,
     copy to public/assets/images/family-representatives/, update family-representative-visuals.json
     and scripts/validate-published-product-photos.mjs, and run MANO validators):
       python3 mano_whiten_and_import_36.py --input ./raw-36-images --repo . --approvals ./reviewed-hashes.json --apply

Accepts either a directory of images or a .zip archive.
Filenames should match the unit slug (e.g. `nan-al110.jpg`, `family--bebelac-ha-400.png`,
`stadin-d-raha-200.webp`).
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import re
import shutil
import subprocess
import sys
import tempfile
from collections import deque
from pathlib import Path
from zipfile import ZipFile

from PIL import Image
Image.MAX_IMAGE_PIXELS = 16_000_000

ARCHIVE_DIR_REL = Path("docs/review/packshots/20261215-final-36-owner-approved")
PUBLIC_DIR_REL = Path("public/assets/images/family-representatives")
FAMILY_VISUALS_REL = Path("src/data/catalog-review/family-representative-visuals.json")
VALIDATOR_REL = Path("scripts/validate-published-product-photos.mjs")
EXCLUSIONS_REL = Path("src/data/catalog-review/photo-exclusions.json")

REPRESENTATIVE_LIMITATION = (
    "تصویر نماینده خانواده محصول؛ حجم، غلظت یا فرمول ممکن است متفاوت باشد. "
    "تنها مرجع دیداری بازار ایران است و برای تایید متن برچسب یا دوز بالینی استفاده نشود."
)

# 4 intentionally held/special-scope units that must never be overwritten by this script.
HELD_KEYS = {
    "family:alfamino-400-recall-review",
    "family:alltone-folimax-30",
    "family:vitabiotics-feroglobin-plus-liquid-200",
    "family:bb-cold-goldaru",
}

# All 36 remaining active units (productKey -> (displayName, category))
TARGET_UNITS: dict[str, tuple[str, str]] = {
    # Batch 1: Specialty Formulas (4)
    "base:nan-al110": ("نان AL 110 نستله (بدون لاکتوز)", "formula"),
    "family:bebelac-ha-400": ("ببلاک HA — ۴۰۰ گرم", "formula"),
    "family:truvital-ar": ("تروویتال AR", "formula"),
    "family:aptamil-fms": ("آپتامیل FMS", "formula"),
    # Batch 2: Oral/Ophthalmic Drops & Suppositories (6)
    "family:acetagrophen-drops-100": ("استاگروفن — قطره خوراکی استامینوفن", "medicine"),
    "family:simethicone-amin": ("دایمتیکون امین — قطره خوراکی سایمتیکون", "medicine"),
    "family:clobiotic-sina-5": ("کلوبیوتیک — قطره چشمی کلرامفنیکل", "medicine"),
    "family:tobradex-reza-5": ("توبرادکس — قطره چشمی توبرامایسین + دگزامتازون", "medicine"),
    "family:acetaminophen-pharmachemi-rectal-125": ("استامینوفن فارماشیمی — شیاف مقعدی ۱۲۵ میلی‌گرم", "medicine"),
    "family:acetaminophen-pharmachemi-rectal-325": ("استامینوفن فارماشیمی — شیاف مقعدی ۳۲۵ میلی‌گرم", "medicine"),
    # Batch 3: Topicals (11)
    "family:hydrocortisone-irandarou-cream-15": ("هیدروکورتیزون ایران دارو — کرم موضعی ۱٪", "medicine"),
    "family:betamethasone-aburaihan-cream-15": ("بتامتازون ابوریحان — کرم موضعی ۰.۱٪", "medicine"),
    "family:betazone-caspian-oint-15": ("بتازون — پماد موضعی بتامتازون ۰.۱٪", "medicine"),
    "family:mometasone-irandarou-cream-15": ("مومتازون ایران دارو — کرم موضعی ۰.۱٪", "medicine"),
    "family:triamcinolone-irandarou-oint-15": ("تریامسینولون ایران دارو — پماد موضعی ۰.۱٪", "medicine"),
    "family:clotrimazole-tehranchemie-cream-15": ("کلوتریمازول تهران شیمی — کرم موضعی ۱٪", "medicine"),
    "family:clotrimazole-pakdaru-sol-20": ("کلوتریمازول پاک دارو — محلول موضعی ۱٪", "medicine"),
    "family:clotrimazole-hydrocortisone-tolid-15": ("کلوتریمازول / هیدروکورتیزون — کرم موضعی", "medicine"),
    "family:clotrimazole-betamethasone-caspian-15": ("کلوتریمازول / بتامتازون — کرم موضعی", "medicine"),
    "family:ketoconazole-daroupakhsh-lotion-20": ("کتوکونازول داروپخش — لوسیون موضعی ۲٪", "medicine"),
    "family:exidel-aburaihan-cream-30": ("اگزیدل — کرم موضعی پیمکرولیموس ۱٪", "medicine"),
    # Batch 4: Respiratory (5)
    "family:salbutamol-ghazi-neb-2p5": ("سالبوتامول شهید قاضی — محلول نبولایزر", "medicine"),
    "family:pulmicort-cobel-neb-025": ("پالمیکورت نبولایزر — ۰.۲۵ میلی‌گرم/میلی‌لیتر", "medicine"),
    "family:pulmicort-cobel-neb-05": ("پالمیکورت نبولایزر — ۰.۵ میلی‌گرم/میلی‌لیتر", "medicine"),
    "family:combiprasal-pars-neb-2p5": ("کامبی پراسال — محلول نبولایزر", "medicine"),
    "family:catosin-plus-sina-mdi-25-125": ("کاتوسین پلاس — اسپری استنشاقی ۲۵/۱۲۵", "medicine"),
    # Batch 5: Oral Medicines (10)
    "family:cephalexin-dana-125": ("سفالکسین ۱۲۵ — پودر سوسپانسیون خوراکی", "medicine"),
    "family:cephalexin-dana-250": ("سفالکسین ۲۵۰ — پودر سوسپانسیون خوراکی", "medicine"),
    "family:zimexir-exir": ("زیمکسیر اکسیر — سوسپانسیون خوراکی آزیترومایسین", "medicine"),
    "family:ondansetron-exir": ("اندانسترون اکسیر — محلول خوراکی", "medicine"),
    "family:domperidone-sinapishgam-120": ("دومپریدون سینا پیشگام — سوسپانسیون خوراکی", "medicine"),
    "family:mebendazole-mehr-100": ("مبندازول ۱۰۰ — قرص جویدنی", "medicine"),
    "family:albendazole-cipla-400": ("آلبندازول ۴۰۰ — قرص جویدنی", "medicine"),
    "family:zoviramin-amin-120": ("زوویرامین امین — سوسپانسیون خوراکی آسیکلوویر", "medicine"),
    "family:oseltamivir-mahhakim-60": ("اسلتامیویر ماه داروی حکیم — پودر محلول خوراکی", "medicine"),
    "family:stadin-d-raha-200": ("ستادین-دی رها — شربت خوراکی", "medicine"),
}

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def normalize_slug(name: str) -> str:
    stem = Path(name).stem.lower().strip()
    stem = re.sub(r"^(?:family|base)[-_]{1,2}", "", stem)
    stem = re.sub(r"[^a-z0-9]+", "-", stem).strip("-")
    return stem


def build_slug_index() -> dict[str, str]:
    index: dict[str, str] = {}
    for key in TARGET_UNITS:
        slug = key.split(":", 1)[1]
        index[normalize_slug(slug)] = key
        index[normalize_slug(key.replace(":", "--"))] = key
    return index


def whiten_background_to_webp(raw_bytes: bytes, tolerance: int = 28, pad_ratio: float = 0.06) -> tuple[bytes, tuple[int, int]]:
    """
    Place packshot on a pure #FFFFFF MANO background without altering package colors or text.
    - Composites transparent pixels onto #FFFFFF.
    - Flood-fills border-connected uniform studio background pixels (within `tolerance` of border median) to #FFFFFF.
    - Trims excess whitespace and adds clean uniform white padding.
    - Encodes static WebP (lossless=True, method=4).
    """
    if len(raw_bytes) > 5_000_000:
        raise ValueError('Image exceeds input size limit')
    with Image.open(io.BytesIO(raw_bytes)) as im:
        if im.width * im.height > 16_000_000 or min(im.size) < 150 or getattr(im, 'n_frames', 1) != 1:
            raise ValueError('Invalid dimensions or animated image')
        im.load()
        rgba = im.convert("RGBA")

    # Composite alpha onto pure white
    white_bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
    rgb = Image.alpha_composite(white_bg, rgba).convert("RGB")
    w, h = rgb.size
    px = rgb.load()

    # Sample border pixels to estimate studio background color
    border_samples = []
    for x in range(w):
        border_samples.append(px[x, 0])
        border_samples.append(px[x, h - 1])
    for y in range(h):
        border_samples.append(px[0, y])
        border_samples.append(px[w - 1, y])

    # Use median RGB of border pixels as reference background
    rs = sorted(c[0] for c in border_samples)
    gs = sorted(c[1] for c in border_samples)
    bs = sorted(c[2] for c in border_samples)
    mid = len(border_samples) // 2
    ref_r, ref_g, ref_b = rs[mid], gs[mid], bs[mid]

    # Only flood-fill if the border is already a relatively light/neutral studio background
    is_light_studio = min(ref_r, ref_g, ref_b) >= 175 and (max(ref_r, ref_g, ref_b) - min(ref_r, ref_g, ref_b)) <= 35
    if is_light_studio:
        visited = bytearray(w * h)
        q: deque[tuple[int, int]] = deque()

        def close_to_bg(r: int, g: int, b: int) -> bool:
            return (
                abs(r - ref_r) <= tolerance
                and abs(g - ref_g) <= tolerance
                and abs(b - ref_b) <= tolerance
                and (max(r, g, b) - min(r, g, b)) <= 35
            )

        for x in range(w):
            for y in (0, h - 1):
                idx = y * w + x
                if not visited[idx] and close_to_bg(*px[x, y]):
                    visited[idx] = 1
                    q.append((x, y))
        for y in range(h):
            for x in (0, w - 1):
                idx = y * w + x
                if not visited[idx] and close_to_bg(*px[x, y]):
                    visited[idx] = 1
                    q.append((x, y))

        while q:
            cx, cy = q.popleft()
            px[cx, cy] = (255, 255, 255)
            for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                if 0 <= nx < w and 0 <= ny < h:
                    nidx = ny * w + nx
                    if not visited[nidx] and close_to_bg(*px[nx, ny]):
                        visited[nidx] = 1
                        q.append((nx, ny))

    # Find tight bounding box of non-white content
    min_x, min_y, max_x, max_y = w, h, -1, -1
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if r < 248 or g < 248 or b < 248:
                if x < min_x:
                    min_x = x
                if y < min_y:
                    min_y = y
                if x > max_x:
                    max_x = x
                if y > max_y:
                    max_y = y

    if max_x >= min_x and max_y >= min_y:
        cropped = rgb.crop((min_x, min_y, max_x + 1, max_y + 1))
        cw, ch = cropped.size
        pad = max(16, int(max(cw, ch) * pad_ratio))
        side = max(cw, ch) + 2 * pad
        canvas = Image.new("RGB", (side, side), (255, 255, 255))
        canvas.paste(cropped, ((side - cw) // 2, (side - ch) // 2))
        final_img = canvas
    else:
        final_img = rgb

    out = io.BytesIO()
    final_img.save(out, format="WEBP", quality=84, method=4)
    return out.getvalue(), final_img.size


def collect_input_files(input_path: Path) -> dict[str, tuple[str, bytes]]:
    slug_index = build_slug_index()
    matched: dict[str, tuple[str, bytes]] = {}

    if input_path.is_file() and input_path.suffix.lower() == ".zip":
        with ZipFile(input_path) as zf:
            for info in zf.infolist():
                if info.is_dir():
                    continue
                p = Path(info.filename)
                if p.suffix.lower() not in IMAGE_EXTS:
                    continue
                key = slug_index.get(normalize_slug(p.name))
                if key and key not in HELD_KEYS:
                    if key in matched or info.file_size > 5_000_000:
                        raise ValueError(f'Duplicate or oversized input: {key}')
                    matched[key] = (p.name, zf.read(info))
    elif input_path.is_dir():
        for p in sorted(input_path.rglob("*")):
            if not p.is_file() or p.suffix.lower() not in IMAGE_EXTS:
                continue
            key = slug_index.get(normalize_slug(p.name))
            if key and key not in HELD_KEYS:
                if key in matched or p.stat().st_size > 5_000_000:
                    raise ValueError(f'Duplicate or oversized input: {key}')
                matched[key] = (p.name, p.read_bytes())
    else:
        raise FileNotFoundError(f"Input path not found or unsupported: {input_path}")

    return matched


def patch_validator_text(text: str, new_pins: list[tuple[str, str, str]]) -> str:
    for marker, suffix, additions in (
        ("const familyExpected = new Map(", ".map(([target,source,hash])", [[k, k, h] for k, h, _ in new_pins]),
        ("const allowedArchives = new Map(", ");", [[k, p] for k, _, p in new_pins]),
    ):
        if text.count(marker) != 1:
            raise ValueError(f"Unexpected validator schema: {marker}")
        start = text.index(marker) + len(marker)
        end = text.index(suffix, start)
        rows = json.loads(text[start:end])
        if any(a[0] in {row[0] for row in rows} for a in additions):
            raise ValueError("Duplicate validator pin")
        text = text[:start] + json.dumps(rows + additions, ensure_ascii=False, separators=(",", ":")) + text[end:]
    return text


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Prepare and import individually reviewed MANO packshots.")
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--repo", default=Path("."), type=Path)
    parser.add_argument("--tolerance", default=28, type=int, choices=range(0, 29))
    parser.add_argument("--preview-dir", type=Path, help="Write review previews outside the repository")
    parser.add_argument("--approvals", type=Path, help="JSON entries keyed by productKey with originalSha256, sha256, ownerVisualApproved=true")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    if args.apply and not args.approvals:
        parser.error("--apply requires explicit review of the original and processed SHA-256 for each image")
    repo = args.repo.resolve()
    matched = collect_input_files(args.input)
    if not matched:
        print("No matching inputs.")
        return 1
    print(f"Matched {len(matched)}/{len(TARGET_UNITS)} filenames; not visual approvals.")
    registry = read_json(repo / FAMILY_VISUALS_REL)
    exact = read_json(repo / "src/data/catalog-review/published-product-photos.json")
    catalog = {x["key"]: x for x in read_json(repo / "src/data/clinical-rules/unified-product-review.json")["items"]}
    excluded_keys = set(read_json(repo / "src/data/clinical-rules/owner-catalog-scope-v71.json")["excludedKeys"]) | HELD_KEYS
    blocked = {x["sha256"] for x in read_json(repo / EXCLUSIONS_REL)["blocked"]}
    existing_keys = {x["productKey"] for x in registry["entries"] + exact["entries"]}
    seen_hashes = {x["sha256"] for x in registry["entries"] + exact["entries"]}
    archive_path = repo / ARCHIVE_DIR_REL / "manifest.json"
    manifest = read_json(archive_path) if archive_path.exists() else {
        "schemaVersion": 1, "mode": "owner_approved_family_representatives", "entries": []
    }
    archive_keys = {x["productKey"] for x in manifest["entries"]}
    approved = read_json(args.approvals) if args.approvals else {}
    writes = {}
    pins = []
    previews = []
    preview_dir = args.preview_dir.resolve() if args.preview_dir else None
    if preview_dir and (preview_dir == repo or repo in preview_dir.parents):
        parser.error("--preview-dir must be outside the repository")
    if preview_dir:
        preview_dir.mkdir(parents=True, exist_ok=True)
    for key, (orig_name, raw) in sorted(matched.items()):
        if key in existing_keys or key in excluded_keys or key in archive_keys or key not in catalog or catalog[key].get("recallHold"):
            print(f"Skipping existing, held, excluded or unknown key: {key}")
            continue
        raw_hash = sha256_bytes(raw)
        if raw_hash in blocked:
            raise ValueError(f"Blocked original: {key}")
        webp, (w, h) = whiten_background_to_webp(raw, tolerance=args.tolerance)
        digest = sha256_bytes(webp)
        if digest in blocked or digest in seen_hashes:
            raise ValueError(f"Blocked or duplicate processed image: {key}")
        seen_hashes.add(digest)
        file = key.replace(":", "--") + ".webp"
        preview = dict(productKey=key, originalSha256=raw_hash, sha256=digest, width=w, height=h, file=file)
        previews.append(preview)
        print(json.dumps(preview, ensure_ascii=False))
        if preview_dir:
            (preview_dir / file).write_bytes(webp)
        if not args.apply:
            continue
        approval = approved.get(key, {})
        if not (approval.get("ownerVisualApproved") is True and approval.get("originalSha256") == raw_hash and approval.get("sha256") == digest):
            raise ValueError(f"Missing exact visual approval: {key}")
        source = approval.get("sourceName")
        if not isinstance(source, str) or not source.strip():
            raise ValueError(f"Missing reviewed source identity: {key}")
        original_file = "original-" + key.replace(":", "--") + Path(orig_name).suffix.lower()
        archive_rel = (ARCHIVE_DIR_REL / file).as_posix()
        for path, data in ((repo / ARCHIVE_DIR_REL / file, webp), (repo / ARCHIVE_DIR_REL / original_file, raw), (repo / PUBLIC_DIR_REL / (digest + ".webp"), webp)):
            if path.exists() or path in writes:
                raise ValueError(f"Refusing to overwrite asset: {path}")
            writes[path] = data
        manifest["entries"].append(dict(**preview, originalFile=original_file, sourceName=source,
            ownerVisualApproved=True, photoApproved=False, labelVerified=False, clinicalApproved=False,
            runtimeImported=False, productionDisplayAllowed=False, processingMethod="white_background_standardization_only"))
        registry["entries"].append(dict(productKey=key, name=catalog[key]["name"], category=catalog[key]["group"],
            path=f"/assets/images/family-representatives/{digest}.webp", sha256=digest,
            visualKind="family_representative", sourceProductKey=key, sourceName=source,
            sourceArchive=archive_rel, clinicalApprovalGranted=False, labelTextVerified=False,
            ownerVisualApproved=True, limitation=REPRESENTATIVE_LIMITATION))
        pins.append((key, digest, archive_rel))
    if preview_dir:
        (preview_dir / "review-report.json").write_bytes(json_bytes(previews))
    if not args.apply or not pins:
        print("No repository changes made.")
        return 0
    writes[archive_path] = json_bytes(manifest)
    writes[repo / FAMILY_VISUALS_REL] = json_bytes(registry)
    validator = repo / VALIDATOR_REL
    writes[validator] = patch_validator_text(validator.read_text(encoding="utf-8"), pins).encode("utf-8")
    backups = {p: p.read_bytes() if p.exists() else None for p in writes}
    try:
        for p, data in writes.items():
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(data)
        subprocess.run(["node", str(VALIDATOR_REL)], cwd=repo, check=True)
        subprocess.run(["python3", "scripts/photo-review/build-complete-image-queue.py"], cwd=repo, check=True)
    except BaseException:
        for p, old in backups.items():
            if old is None:
                p.unlink(missing_ok=True)
            else:
                p.write_bytes(old)
        raise
    print(f"Imported {len(pins)} reviewed references; both validators passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
