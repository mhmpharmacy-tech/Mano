"""Acquire candidate originals for three catalog records. Never approve or publish."""
from html.parser import HTMLParser
from urllib.parse import urljoin
import hashlib
import importlib.util
import json
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
def load(name, filename):
    spec = importlib.util.spec_from_file_location(name, HERE / filename)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

discovery = load("discovery", "discover-catalog-image-links.py")
acquisition = load("acquisition", "acquire-discovered-catalog-batch0.py")
ROWS = [
  {
    "key": "family:amoxicillin-farabi",
    "page": "https://daroomaroo.com/product/%D8%B3%D9%88%D8%B3%D9%BE%D8%A7%D9%86%D8%B3%DB%8C%D9%88%D9%86-%D8%A2%D9%85%D9%88%DA%A9%D8%B3%DB%8C-%D8%B3%DB%8C%D9%84%DB%8C%D9%86-%D9%81%D8%A7%D8%B1%D8%A7%D8%A8%DB%8C-250-%D9%85%DB%8C%D9%84%DB%8C/"
  },
  {
    "key": "family:azithromycin-farabi",
    "page": "https://daroomaroo.com/product/%D8%B3%D9%88%D8%B3%D9%BE%D8%A7%D9%86%D8%B3%DB%8C%D9%88%D9%86-%D8%A2%D8%B2%DB%8C%D8%AA%D8%B1%D9%88%D9%85%D8%A7%DB%8C%D8%B3%DB%8C%D9%86-%D9%81%D8%A7%D8%B1%D8%A7%D8%A8%DB%8C-200%D9%85%DB%8C%D9%84%DB%8C/"
  },
  {
    "key": "family:afamox-afachemi",
    "page": "https://daroomaroo.com/product/%D8%B3%D9%88%D8%B3%D9%BE%D8%A7%D9%86%D8%B3%DB%8C%D9%88%D9%86-%D8%A2%D9%81%D8%A7%D9%85%D9%88%DA%A9%D8%B3-250%D9%85%DB%8C%D9%84%DB%8C-%DA%AF%D8%B1%D9%85-5-%D9%85%DB%8C%D9%84%DB%8C-%D9%84%DB%8C%D8%AA/"
  }
]

class ProductImages(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
    def handle_starttag(self, tag, attrs):
        if tag != "img":
            return
        a = dict(attrs)
        classes = a.get("class", "")
        if "wp-post-image" not in classes and "attachment-woocommerce_single" not in classes:
            return
        for field in ("data-large_image", "data-src", "src"):
            if a.get(field):
                self.urls.append(a[field])

def run(out):
    catalog = {p["key"] for p in json.loads((ROOT / "src/data/clinical-rules/unified-product-review.json").read_text())["items"]}
    out.mkdir(parents=True, exist_ok=False)
    results = []
    Image.MAX_IMAGE_PIXELS = 20_000_000
    for row in ROWS:
        assert row["key"] in catalog and urlsplit(row["page"]).hostname == "daroomaroo.com"
        result = dict(**row, status="not_acquired", photoApproved=False, labelVerified=False, clinicalApproved=False, runtimeImported=False, attempts=[])
        try:
            html = discovery.fetch(row["page"])
            page = discovery.parse(row["page"], html)
            images = ProductImages()
            images.feed(html)
            page["candidates"] = [dict(url=urljoin(row["page"], u)) for u in images.urls] + page["candidates"]
            result["pageTitle"] = page["pageTitle"]
            for candidate in page["candidates"][:3]:
                url = candidate["url"]
                if urlsplit(url).hostname != "daroomaroo.com":
                    continue
                try:
                    raw, fmt, width, height, final = acquisition.acquire(url, "daroomaroo.com")
                    digest = hashlib.sha256(raw).hexdigest()
                    if digest == "c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00":
                        continue
                    filename = row["key"].replace(":", "--") + "." + acquisition.FORMATS[fmt]
                    (out / filename).write_bytes(raw)
                    result.update(status="candidate_unreviewed", file=filename, sourceImageUrl=url, finalUrl=final, sha256=digest, width=width, height=height)
                    break
                except (OSError, ValueError, Image.DecompressionBombError) as error:
                    result["attempts"].append(dict(url=url, error=str(error)[:160]))
        except (OSError, ValueError, LookupError) as error:
            result["attempts"].append(dict(error=str(error)[:160]))
        results.append(result)
        time.sleep(1)
    (out / "report.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(results, ensure_ascii=False))
if __name__ == "__main__":
    run(Path(sys.argv[1]).resolve())
