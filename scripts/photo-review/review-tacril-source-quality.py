"""Acquire two exact Tacril listings for visual review only. Never promote automatically."""
import hashlib
import importlib.util
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("acquisition", Path(__file__).with_name("acquire-family-packshots.py"))
acquisition = importlib.util.module_from_spec(spec)
spec.loader.exec_module(acquisition)
TARGETS = [
    ("family:tacril-tehranchemie-003-30", "tacril-003", "https://digionlinepharmacy.com/product/tacril-0-03-topical-oint/", "https://digionlinepharmacy.com/wp-content/uploads/2024/03/TACRIL-0.03-TOPICAL-OINT.jpg"),
    ("family:tacril-tehranchemie-01-30", "tacril-01", "https://digionlinepharmacy.com/product/tacril-0-1-topical-oint/", "https://digionlinepharmacy.com/wp-content/uploads/2024/03/TACRIL-0.1-TOPICAL-OINT.jpg"),
]

def geometry(path):
    with Image.open(path) as source:
        im = ImageOps.exif_transpose(source).convert("RGB")
        difference = ImageChops.difference(im, Image.new("RGB", im.size, "white")).convert("L")
        bounds = difference.point(lambda value: 255 if value > 32 else 0).getbbox()
        return im.size, bounds

def main(output):
    output.mkdir(parents=True, exist_ok=False)
    (output / "originals").mkdir()
    registry = json.loads((ROOT / "src/data/catalog-review/normalized-display-photos.json").read_text())
    rows = []
    sheet = Image.new("RGB", (800, 440), "white")
    draw = ImageDraw.Draw(sheet)
    for index, (key, slug, page, image) in enumerate(TARGETS):
        current = next(r for r in registry["entries"] if key in r["productKeys"])
        original = ROOT / "public" / current["sourcePath"].lstrip("/")
        row = acquisition.download({"id": slug, "photoReference": {"page": page, "image": image}}, output)
        row.update(productKey=key, currentSourceSha256=current["sourceSha256"], clinicalApproval=False, publicationApproved=False)
        row["currentSize"], row["currentBounds"] = geometry(original)
        if row.get("originalFile"):
            candidate = output / row["originalFile"]
            row["candidateSize"], row["candidateBounds"] = geometry(candidate)
            for column, path in enumerate([original, candidate]):
                with Image.open(path) as im:
                    thumb = ImageOps.contain(im.convert("RGB"), (360, 185))
                    sheet.paste(thumb, (column*400+(400-thumb.width)//2, index*220+15))
                draw.text((column*400+12,index*220+202), slug + (" current" if column==0 else " candidate"), fill="black")
        rows.append(row)
    sheet.save(output / "comparison.png")
    (output / "review.json").write_text(json.dumps({"scope":"review_only","rows":rows}, indent=2, ensure_ascii=False))
    print(json.dumps([{k:r.get(k) for k in ("productKey","status","currentSize","candidateSize","originalSha256")} for r in rows]))

if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
