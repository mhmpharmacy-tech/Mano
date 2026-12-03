#!/usr/bin/env python3
"""Archive original product images and display derivatives for private identity review."""
import hashlib
import io
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
ALLOWED = {"darunet.com", "kimiakalarazi.com", "dkstatics-public.digikala.com", "api.sabads.com", "bsk.ir", "daroocheh.com", "daroomar.com", "daroomaroo.com", "digionlinepharmacy.com", "dr-shima.com", "firooz.com", "irc.fda.gov.ir", "khayyampharmacy.com", "multikade.ir", "pharmindo.com", "www.davacenter.com", "www.nestle.ir"}
EXTENSIONS = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}
MAX_BYTES = 8 * 1024 * 1024


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def is_placeholder_url(url):
    path = urlparse(url).path.lower()
    return bool(re.search(r"(?:^|/)(?:molecule|placeholder|no[-_]?image|default[-_]?image|banner|logo)(?:[._/-]|$)", path))


def download(product, out):
    reference = product["photoReference"]
    row = dict(id=product["id"], page=reference["page"], image=reference["image"],
               status="not_acquired", clinicalApproval=None, photoApproval=None,
               reusePermission="not_verified")
    try:
        if is_placeholder_url(reference["image"]):
            raise ValueError("generic or promotional image URL")
        url = urlparse(reference["image"])
        if url.scheme != "https" or url.hostname not in ALLOWED or url.username or url.password or url.port not in (None, 443):
            raise ValueError("unapproved source")
        request = Request(reference["image"], headers={"User-Agent": "MANO product evidence review/1.0"})
        with build_opener(NoRedirect()).open(request, timeout=15) as response:
            raw = response.read(MAX_BYTES + 1)
        if not 32 < len(raw) <= MAX_BYTES:
            raise ValueError("image size")
        with Image.open(io.BytesIO(raw)) as image:
            extension = EXTENSIONS.get(image.format)
            if not extension or getattr(image, "n_frames", 1) != 1 or min(image.size) < 120 or image.width * image.height > 20_000_000:
                raise ValueError("unsupported image")
            display = ImageOps.exif_transpose(image).convert("RGBA")
            # Trim fully transparent margins only. Printed white borders can carry label information.
            bounds = display.getchannel("A").getbbox()
            if bounds is None:
                raise ValueError("blank image")
            display = display.crop(bounds)
            display.thumbnail((1200, 1200), Image.Resampling.LANCZOS)
            buffer = io.BytesIO()
            display.save(buffer, format="WEBP", quality=92, method=5)
        normalized = buffer.getvalue()
        original_path = Path("originals") / (product["id"] + "." + extension)
        display_path = product["id"] + ".webp"
        (out / original_path).write_bytes(raw)
        (out / display_path).write_bytes(normalized)
        row.update(status="candidate_unreviewed", retrievedAt=datetime.now(timezone.utc).isoformat(),
                   originalFile=str(original_path), displayFile=display_path,
                   originalSha256=hashlib.sha256(raw).hexdigest(),
                   sha256=hashlib.sha256(normalized).hexdigest())
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        row["errorType"] = type(error).__name__
        if hasattr(error, "code"):
            row["httpStatus"] = error.code
    return row




def photo_group_key(product):
    identity = product.get("reportedIdentity") or {}
    fields = tuple(identity.get(field) for field in ("active", "form", "strength"))
    if product["category"] == "medicine" and all(isinstance(v, str) and v.strip() for v in fields):
        return ("medicine", *fields)
    return ("individual", product["id"])


def build_photo_queue(registry, screened):
    groups = {}
    for p in registry["products"]:
        groups.setdefault(photo_group_key(p), []).append(p)
    queue = []
    for key, members in groups.items():
        references = [p for p in members if p.get("photoReference") is not None]
        references.sort(key=lambda p: (screened.get(p["id"]) != p["photoReference"]["image"],
                                       p["photoReference"]["type"] != "manufacturer", p["id"]))
        queue.append(dict(group=list(key), members=[p["id"] for p in members],
                          candidates=[p["id"] for p in references],
                          status="reference_available" if references else "missing_reference"))
    return sorted(queue, key=lambda g: (g["status"] != "missing_reference", g["group"][0] != "medicine", -len(g["members"]), g["members"][0]))


def acquire_group(products, out, downloader=download):
    """Try sources in priority order until one file succeeds; keep a row for every reference."""
    report = []
    winner = None
    for p in products:
        if winner is None:
            row = downloader(p, out)
            if row["status"] == "candidate_unreviewed":
                winner = p["id"]
        else:
            ref = p["photoReference"]
            row = dict(id=p["id"], page=ref["page"], image=ref["image"],
                       status="shared_reference_not_downloaded", representative=winner,
                       clinicalApproval=None, photoApproval=None, reusePermission="not_verified")
        report.append(row)
    return report


def mark_duplicate_images(report):
    """Flag identical originals OR display derivatives; do not auto-assign a representative."""
    groups = {}
    for field in ("originalSha256", "sha256"):
        by_hash = {}
        for row in report:
            if row.get(field):
                by_hash.setdefault(row[field], []).append(row["id"])
        for ids in by_hash.values():
            if len(ids) > 1:
                for pid in ids:
                    groups.setdefault(pid, set()).update(other for other in ids if other != pid)
    for row in report:
        if row["id"] in groups:
            row.update(status="duplicate_needs_identity_review",
                       sameImageAs=sorted(groups[row["id"]]))



def build_group_coverage(queue, report, screened):
    """Count unique photo groups, not brands; no download or source link equals approval."""
    by_id = {row["id"]: row for row in report}
    counts = dict(total_groups=len(queue), missing_reference=0, needs_visual_screen=0,
                  screened_not_acquired=0, duplicate_needs_identity_review=0,
                  ready_for_staging=0, approved=0)
    items = []
    for group in queue:
        ids = group["candidates"]
        eligible = [pid for pid in ids if pid in screened]
        ready = [pid for pid in eligible if by_id.get(pid, {}).get("status") == "candidate_unreviewed"]
        duplicate = [pid for pid in eligible if by_id.get(pid, {}).get("status") == "duplicate_needs_identity_review"]
        if not ids:
            state = "missing_reference"
        elif not eligible:
            state = "needs_visual_screen"
        elif ready:
            state = "ready_for_staging"
        elif duplicate:
            state = "duplicate_needs_identity_review"
        else:
            state = "screened_not_acquired"
        counts[state] += 1
        items.append(dict(group=group["group"], members=group["members"], references=ids,
                          screened=eligible, status=state, candidate=ready[0] if ready else None))
    return dict(schemaVersion=1, mode="review_only", counts=counts, items=items)


def build_coverage(registry, report):
    """Inventory every product exactly once, including unlinked and failed downloads."""
    rows_by_id = {row["id"]: row for row in report}
    if len(rows_by_id) != len(report):
        raise ValueError("duplicate acquisition results")
    expected = {p["id"] for p in registry["products"] if p.get("photoReference") is not None}
    if set(rows_by_id) != expected:
        raise ValueError("acquisition report does not match source references")
    counts = dict(total_products=0, source_links=0, missing_reference=0,
                  not_acquired=0, candidate_unreviewed=0,
                  duplicate_needs_identity_review=0, shared_reference_not_downloaded=0, approved_images=0)
    items = []
    for p in registry["products"]:
        row = rows_by_id.get(p["id"])
        state = row["status"] if row else "missing_reference"
        if state not in ("missing_reference", "not_acquired", "candidate_unreviewed", "duplicate_needs_identity_review", "shared_reference_not_downloaded"):
            raise ValueError("unexpected acquisition status")
        counts["total_products"] += 1
        counts["source_links"] += int(row is not None)
        counts[state] += 1
        item = dict(id=p["id"], name=p["name"], category=p["category"],
                    status=state, source=p["source"], photoApproval=None)
        if row:
            for key in ("page", "image", "displayFile", "sha256", "originalSha256",
                        "errorType", "httpStatus", "sameImageAs", "representative"):
                if key in row:
                    item[key] = row[key]
        items.append(item)
    if counts["total_products"] != sum(counts[k] for k in
            ("missing_reference", "not_acquired", "candidate_unreviewed", "duplicate_needs_identity_review", "shared_reference_not_downloaded")):
        raise ValueError("coverage totals do not reconcile")
    return dict(schemaVersion=1, mode="review_only", registryRevision=registry["revision"],
                counts=counts, items=items)


def acquire(out, queue_only=False):
    out = Path(out).expanduser().resolve()
    if out == ROOT or ROOT in out.parents:
        raise ValueError("private output must be outside repository")
    registry = json.loads((ROOT / "src/data/clinical-rules/family-care-intake.json").read_text())
    if registry["mode"] != "review_only":
        raise ValueError("unexpected registry mode")
    products = {p["id"]: p for p in registry["products"]}
    screen = json.loads((ROOT / "src/data/catalog-review/family-photo-visual-screen.json").read_text())
    if screen.get("schemaVersion") != 1 or screen.get("mode") != "source_visual_screen_only":
        raise ValueError("invalid visual screening manifest")
    screened = {}
    for entry in screen["entries"]:
        pid = entry["id"]
        if pid in screened or entry["status"] != "single_product_packshot_candidate" or (products.get(pid, {}).get("photoReference") or {}).get("image") != entry["image"]:
            raise ValueError("visual screening identity mismatch")
        screened[pid] = entry["image"]
    queue = build_photo_queue(registry, screened)
    ids = [p["id"] for p in registry["products"]]
    if len(set(ids)) != len(ids) or not all(re.fullmatch(r"[a-z0-9][a-z0-9-]*", pid) for pid in ids):
        raise ValueError("invalid or duplicate product IDs")
    out.mkdir(mode=0o700, parents=True, exist_ok=False)
    (out / "photo-queue.json").write_text(json.dumps(queue, ensure_ascii=False, indent=2), encoding="utf-8")
    if queue_only:
        print("Photo groups:", len(queue), "; lacking reference:", sum(g["status"] == "missing_reference" for g in queue))
        return
    (out / "originals").mkdir(mode=0o700)
    Image.MAX_IMAGE_PIXELS = 20_000_000
    with ThreadPoolExecutor(max_workers=4) as pool:
        batches = list(pool.map(lambda g: acquire_group([products[pid] for pid in g["candidates"]], out), queue))
    report = [row for batch in batches for row in batch]
    mark_duplicate_images(report)
    (out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    coverage = build_coverage(registry, report)
    (out / "coverage.json").write_text(json.dumps(coverage, ensure_ascii=False, indent=2), encoding="utf-8")
    group_coverage = build_group_coverage(queue, report, screened)
    (out / "group-coverage.json").write_text(json.dumps(group_coverage, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Unique image group coverage:", json.dumps(group_coverage["counts"], ensure_ascii=False))
    print("Photo coverage:", json.dumps(coverage["counts"], ensure_ascii=False))
    print("Photo groups:", len(queue), "; lacking reference:", sum(g["status"] == "missing_reference" for g in queue))
    print("Coverage includes all family records; downloaded candidates are NOT approved product images.")


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3) or (len(sys.argv) == 3 and sys.argv[2] != "--queue-only"):
        raise SystemExit("usage: acquire-family-packshots.py /private/new-folder [--queue-only]")
    acquire(sys.argv[1], queue_only=len(sys.argv) == 3)
