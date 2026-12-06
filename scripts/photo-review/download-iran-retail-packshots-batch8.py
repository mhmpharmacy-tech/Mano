"""Fetch Iranian retailer reference images; no automatic approval, reconstruction, or cropping."""
import hashlib
import io
import json
import re
from urllib.error import HTTPError, URLError
import time
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "scripts/photo-review/iran-retail-packshots-batch8.json"
OUTPUT = ROOT / "iran-retail-packshot-candidates-batch8"
HOSTS = {"jahaneshimi.com", "www.jahaneshimi.com", "mer30daru.com", "www.mer30daru.com"}
EXPECTED = {"PNG", "JPEG", "WEBP"}

def checked_url(url):
    p = urlsplit(url)
    if p.scheme != "https" or p.hostname not in HOSTS or p.username or p.password or p.port not in (None, 443):
        raise ValueError("URL outside retailer HTTPS allowlist")
    return url

class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        checked_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def acquire():
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if manifest.get("schemaVersion") != 1 or manifest.get("mode") != "download_originals_for_internal_review_only":
        raise ValueError("Invalid review manifest")
    sources = manifest["sources"]
    if len(sources) != 2 or len({s["id"] for s in sources}) != 2 or len({s["url"] for s in sources}) != 2:
        raise ValueError("Expected two distinct historical retailer/editorial references")
    OUTPUT.mkdir(exist_ok=True)
    Image.MAX_IMAGE_PIXELS = 20_000_000
    opener = build_opener(SafeRedirect())
    records = []
    for source in sources:
        entry = dict(source, status="FAILED", photoApproved=False, labelVerified=False, assetImported=False)
        try:
            if not re.fullmatch(r"[a-z0-9-]+", source["id"]):
                raise ValueError("Invalid candidate ID")
            url = checked_url(source["url"])
            for attempt in range(3):
                try:
                    with opener.open(Request(url, headers={"User-Agent": "MANO-Kid internal pharmacy packshot review"}), timeout=20) as response:
                        final_url = checked_url(response.geturl())
                        mime = response.headers.get_content_type()
                        if mime not in {"image/png", "image/jpeg", "image/webp", "application/octet-stream"}:
                            raise ValueError("Unexpected content type")
                        data = response.read(12_000_001)
                    break
                except (URLError, TimeoutError, ConnectionError) as exc:
                    if isinstance(exc, HTTPError) and exc.code not in {408, 429, 500, 502, 503, 504}:
                        raise
                    if attempt == 2:
                        raise
                    time.sleep(2 ** (attempt + 1))
            if not 0 < len(data) <= 12_000_000:
                raise ValueError("Empty or oversized source")
            with Image.open(io.BytesIO(data)) as img:
                fmt, (width, height) = img.format, img.size
                if fmt not in EXPECTED or width < 100 or height < 100 or width * height > 20_000_000:
                    raise ValueError("Unusable image format or dimensions")
                img.verify()
            ext = {"PNG": ".png", "JPEG": ".jpg", "WEBP": ".webp"}[fmt]
            name = source["id"] + ext
            (OUTPUT / name).write_bytes(data)
            entry.update(status="REFERENCE_ACQUIRED_PENDING_VISUAL_REVIEW", file=name, bytes=len(data), sha256=hashlib.sha256(data).hexdigest(), width=width, height=height, finalUrl=final_url, requiresSeparateVariantCrop=len(source["productKeys"]) > 1)
        except Exception as exc:
            entry["error"] = str(exc)[:300]
        records.append(entry)
        print(source["id"], entry["status"], entry.get("error", ""))
        time.sleep(1)
    report = {"mode": "unverified_originals_only", "records": records, "acquiredReferences": sum(r["status"].startswith("REFERENCE_ACQUIRED") for r in records), "approvedPhotos": 0}
    (OUTPUT / "acquisition-report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    # Surface partial/failed downloads in CI, but always preserve the report.
    if report["acquiredReferences"] != len(sources):
        raise SystemExit("One or more source images could not be downloaded")

if __name__ == "__main__":
    acquire()
