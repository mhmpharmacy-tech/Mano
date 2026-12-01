"""One-shot retrieval of source photos for packaging identity review.
Never writes to the app asset directories or makes a commit.
"""
import hashlib
import json
from pathlib import Path
import re
import time
import urllib.request
import urllib.error

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

root = Path(__file__).resolve().parents[2]
manifest = root / "scripts/photo-review/darukade-sources.txt"
catalog = json.loads((root / "src/data/catalog-review/pediatric-products.json").read_text(encoding="utf-8"))
allowed = {(c["id"], p["id"]) for c in catalog["categories"] for p in c["products"]}
rows = [tuple(s.split("|")) for s in manifest.read_text(encoding="utf-8").splitlines() if s]
assert len(rows) == 69 and len({(c,p) for c,p,_ in rows}) == 69
assert all((c,p) in allowed and re.fullmatch(r"[a-z0-9_-]+",c) and re.fullmatch(r"[a-z0-9_-]+",p) and re.fullmatch(r"[0-9]+\.jpg",f) for c,p,f in rows)
out = root / "darukade-photo-candidates"
out.mkdir(exist_ok=True)
opener = urllib.request.build_opener(NoRedirect())
report = []
stop = False
failures = 0
seen = set()
for category, product, filename in rows:
    url = "https://statics.darukade.com/Images/Products/" + filename
    record = {"category": category, "id": product, "source": url, "identity": "pending", "status": "not_attempted"}
    if not stop:
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "MANOKid-photo-review/1.0", "Accept": "image/jpeg"})
            with opener.open(request, timeout=12) as response:
                if response.status != 200 or response.headers.get_content_type() != "image/jpeg":
                    raise ValueError("unexpected response type")
                data = response.read(4 * 1024 * 1024 + 1)
            if not (20 < len(data) <= 4 * 1024 * 1024 and data.startswith(b"\xff\xd8") and data.endswith(b"\xff\xd9")):
                raise ValueError("invalid or oversized JPEG")
            digest = hashlib.sha256(data).hexdigest()
            if digest in seen:
                raise ValueError("duplicate candidate")
            seen.add(digest)
            dest = out / category / (product + ".jpg")
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            record.update(status="downloaded_candidate", bytes=len(data), sha256=digest)
            failures = 0
        except urllib.error.HTTPError as error:
            record.update(status="failed", reason="HTTP " + str(error.code))
            failures += 1
            if error.code in (401, 403, 429):
                stop = True
        except (OSError, ValueError) as error:
            record.update(status="failed", reason=str(error)[:200])
            failures += 1
        if failures >= 3:
            stop = True
        print(product, record["status"], record.get("reason", ""), flush=True)
        time.sleep(1.0)
    report.append(record)
(out / "download-report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
count = sum(r["status"] == "downloaded_candidate" for r in report)
print(f"Downloaded {count} / {len(report)} unverified candidates; no assets approved.")
