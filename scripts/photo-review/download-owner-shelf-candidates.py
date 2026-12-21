"""Download source candidates for human package review. Never publish automatically."""
import hashlib
import io
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse, quote
from urllib.request import Request, urlopen
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
QUEUE = ROOT / "docs/review/catalog-photo-discovery/20261221-owner-photos-gap-queue.json"
OUT = ROOT / "docs/review/owner-shelf-candidates-20261221"
HOSTS = {"www.davacenter.com", "ebneyamin.ir", "daroozhi.com", "asamdaroo.com", "www.ramin24.com", "mosbatesabz.com"}
SOURCES = {
    "pack:ardene-baby-moisturizing-75": ["https://www.ramin24.com/products/85880", "https://ebneyamin.ir/Store/ardene-baby-moisturizing-cream-75-g/"],
    "pack:firooz-baby-body-lavender-300": ["https://asamdaroo.com/product/firooz-baby-body-shampoo-with-lavender/"],
    "pack:gmp-prodigest-30": ["https://asamdaroo.com/product/gostaresh-milad-pharmed-prodigest-pouya-30-caps/", "https://ebneyamin.ir/Store/gostaresh-milad-pharmed-prodigest-pouya-30-caps/"],
    "pack:ardene-healing-soothing-50": ["https://asamdaroo.com/product/ardene-healing-and-soothing-cream-50-ml/", "https://mosbatesabz.com/product/ardene-healing-and-soothing-cream-50ml/"],
}
KEYS = {"pack:ardene-baby-moisturizing-75", "pack:firooz-baby-body-lavender-300",
        "pack:gmp-prodigest-30", "pack:gmp-proflor-pouya-10", "pack:ardene-healing-soothing-50"}

class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and (a.get("property") or a.get("name")) in ("og:image", "twitter:image"):
            if a.get("content"):
                self.images.append(a["content"])

def download(url):
    if urlparse(url).scheme != "https":
        raise ValueError("HTTPS required")
    with urlopen(Request(quote(url, safe=":/?&=%+#@"), headers={"User-Agent": "Mozilla/5.0"}), timeout=40) as r:
        if urlparse(r.url).scheme != "https":
            raise ValueError("Unexpected redirect")
        data = r.read(20_000_001)
    if len(data) > 20_000_000:
        raise ValueError("Response too large")
    return data

def digest(data):
    return hashlib.sha256(data).hexdigest()

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    records = []
    for row in json.loads(QUEUE.read_text())["rows"]:
        key = row.get("catalogKey")
        if key not in KEYS:
            continue
        url = row["sourceUrl"]
        record = {"key": key, "sourcePage": url, "status": "needs_visual_review"}
        try:
            if urlparse(url).hostname not in HOSTS:
                raise ValueError("Unexpected source host")
            errors = []
            for candidate in SOURCES.get(key, []) + [url]:
                try:
                    if urlparse(candidate).hostname not in HOSTS:
                        raise ValueError("Unexpected source host")
                    parser = Metadata()
                    parser.feed(download(candidate).decode("utf-8", errors="replace"))
                    if not parser.images:
                        raise ValueError("No Open Graph image")
                    image_url = urljoin(candidate, parser.images[0])
                    data = download(image_url)
                    with Image.open(io.BytesIO(data)) as check:
                        check.verify()
                    record["sourcePage"] = candidate
                    break
                except Exception as exc:
                    errors.append(str(exc))
            else:
                raise ValueError("; ".join(errors))
            with Image.open(io.BytesIO(data)) as original:
                original.load()
                fmt = original.format.lower()
                if fmt not in ("jpeg", "png", "webp"):
                    raise ValueError("Unsupported image format")
                if min(original.size) < 150:
                    raise ValueError("Image too small")
                slug = key.split(":", 1)[1]
                filename = slug + "." + fmt
                (OUT / filename).write_bytes(data)
                preview = ImageOps.contain(original.convert("RGB"), (1312, 1312))
                canvas = Image.new("RGB", (1600, 1600), "white")
                canvas.paste(preview, ((1600-preview.width)//2, (1600-preview.height)//2))
                preview_name = slug + "-preview.webp"
                canvas.save(OUT / preview_name, "WEBP", lossless=True)
                record.update(imageUrl=image_url, original=filename, originalSha256=digest(data),
                              preview=preview_name, previewSha256=digest((OUT / preview_name).read_bytes()),
                              limitation="Preview retains source background. Identity and SOP require visual review.")
        except Exception as exc:
            record.update(status="download_failed", error=str(exc))
        records.append(record)
    if {r["key"] for r in records} != KEYS:
        raise ValueError("Queue scope changed")
    (OUT / "manifest.json").write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")

if __name__ == "__main__":
    main()
