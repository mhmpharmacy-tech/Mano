"""Normalize visually reviewed shelf originals and attach them to identity-only intake."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[2]
REVIEW = ROOT / "docs/review/owner-shelf-candidates-20261221"
INTAKE = ROOT / "src/data/catalog-review/owner-intake-package-references.json"
LEDGER = ROOT / "docs/review/catalog-photo-discovery/20261220-owner-intake-batch-ledger.json"
QUEUE = ROOT / "docs/review/catalog-photo-discovery/20261221-owner-photos-gap-queue.json"
PUBLIC = ROOT / "public/assets/images/products"

def sha(data):
    return hashlib.sha256(data).hexdigest()

def normalize(image):
    rgb = image.convert("RGB")
    # Identify only the background connected to the outside of the photograph.
    bg = rgb.getpixel((0, 0))
    def classify(pixel):
        return 128 if min(pixel) > 220 and max(abs(a-b) for a,b in zip(pixel, bg)) <= 24 else 255
    mask = Image.new("L", rgb.size)
    mask.putdata([classify(p) for p in rgb.getdata()])
    mask = ImageOps.expand(mask, border=1, fill=128)
    ImageDraw.floodfill(mask, (0, 0), 0)
    mask = mask.crop((1, 1, mask.width-1, mask.height-1)).point(lambda p: 0 if p == 0 else 255)
    box = mask.getbbox()
    if not box:
        raise ValueError("No foreground")
    crop = Image.composite(rgb, Image.new("RGB", rgb.size, "white"), mask).crop(box)
    scale = 1312 / max(crop.size)
    crop = crop.resize(tuple(max(1, round(d * scale)) for d in crop.size), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (1600, 1600), "#FFFFFF")
    canvas.paste(crop, ((1600-crop.width)//2, (1600-crop.height)//2))
    return canvas

def main():
    manifest = json.loads((REVIEW / "manifest.json").read_text())
    intake = json.loads(INTAKE.read_text())
    ledger = json.loads(LEDGER.read_text())
    queue = json.loads(QUEUE.read_text())
    outputs = []
    for item in manifest:
        if item["status"] != "needs_visual_review":
            raise ValueError("Unreviewed source")
        key = item["key"]
        original = REVIEW / item["original"]
        if sha(original.read_bytes()) != item["originalSha256"]:
            raise ValueError("Original hash mismatch: " + key)
        slug = key.split(":", 1)[1]
        name = "mano-intake-" + slug + ".webp"
        out = PUBLIC / name
        with Image.open(original) as image:
            normalized = normalize(image)
            normalized.save(out, "WEBP", lossless=True, method=6)
        digest = sha(out.read_bytes())
        row = next(x for x in intake["items"] if x["key"] == key)
        row.update(evidenceType="retailer_and_reviewed_pack", sourceUrl=item["sourcePage"],
                   photo={"path": "/assets/images/products/" + name, "sha256": digest,
                          "originalSha256": item["originalSha256"], "sourceImageUrl": item["imageUrl"],
                          "rights": "retailer_published_source"})
        receipt = next(x for x in ledger["entries"] if x.get("catalogKey") == key)
        receipt.update(decision="identity_page_with_photo", holdReason=None, evidenceUrl=item["sourcePage"],
                       imageReceiptSha256=item["originalSha256"], imageDerivativeSha256=digest,
                       imageSourceUrl=item["imageUrl"], imageRightsStatus="retailer_published_source",
                       sourceOriginalPath=str(original.relative_to(ROOT)), imageOrigin="retailer_photo_background_normalization",
                       clinicalApprovalGranted=False, labelTextVerified=False, publicationScope="visual_identification_only")
        q = next(x for x in queue["rows"] if x.get("catalogKey") == key)
        q.update(status="visual_reference_added", sourceUrl=item["sourcePage"], photoPath=row["photo"]["path"])
        q["notes"] = "تصویر منبع بررسی و استاندارد شد؛ تأیید بالینی صادر نشده است."
        outputs.append({"key": key, "originalSha256": item["originalSha256"], "sha256": digest,
                        "path": str(out.relative_to(ROOT))})
    if len(outputs) != 5 or len({x["key"] for x in outputs}) != 5:
        raise ValueError("Unexpected scope")
    for path, obj in ((INTAKE, intake), (LEDGER, ledger), (QUEUE, queue),
                      (REVIEW / "normalized-receipts.json", outputs)):
        path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")

if __name__ == "__main__":
    main()
