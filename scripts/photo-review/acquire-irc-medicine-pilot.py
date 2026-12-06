"""Download only explicitly enumerated IRC packaging candidates; never publish."""
import hashlib, importlib.util, json, re, sys
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("acquisition", Path(__file__).with_name("acquire-discovered-catalog-batch0.py"))
a = importlib.util.module_from_spec(spec)
spec.loader.exec_module(a)
HOST = "irc.fda.gov.ir"
a.HOSTS.add(HOST)
doc = json.loads((ROOT / "docs/review/catalog-photo-discovery/20261206-irc-medicine-pilot.json").read_text(encoding="utf-8"))
out = Path(sys.argv[1]).resolve()
if out == ROOT or ROOT in out.parents:
    raise ValueError("external output required")
out.mkdir(parents=True, exist_ok=False)
(out / "originals").mkdir()
catalog = {r["key"] for r in json.loads((ROOT / "src/data/clinical-rules/unified-product-review.json").read_text())["items"]}
rows = []
for item in doc["rows"]:
    key = item["key"]
    if key not in catalog or not re.fullmatch(r"family:[a-z0-9_-]+", key):
        raise ValueError("unknown product")
    row = dict(productKey=key, page=item["page"], identity=item["identity"], attempts=[], photoApproved=False, labelVerified=False, clinicalApproved=False, runtimeImported=False, reusePermission="not_verified")
    for i, url in enumerate(item["urls"]):
        p = urlsplit(url)
        if p.scheme != "https" or p.hostname != HOST or p.path != "/AttachmentApi/LoadAttachment" or not re.fullmatch(r"[0-9a-f-]{36}", parse_qs(p.query).get("id", [""])[0]):
            raise ValueError("unexpected attachment")
        try:
            raw, fmt, w, h, final = a.acquire(url, HOST)
            filename = "originals/" + key.replace(":", "--") + "-" + str(i+1) + "." + a.FORMATS[fmt]
            (out / filename).write_bytes(raw)
            row["attempts"].append(dict(url=url, finalUrl=final, file=filename, sha256=hashlib.sha256(raw).hexdigest(), width=w, height=h, bytes=len(raw), status="candidate_unreviewed"))
        except (OSError, ValueError, a.Image.DecompressionBombError) as exc:
            row["attempts"].append(dict(url=url,status="not_acquired",reason=str(exc)[:200]))
    rows.append(row)
report = dict(mode="unverified_originals_only", rows=rows, acquired=sum("file" in x for r in rows for x in r["attempts"]), approvedPhotos=0)
(out / "acquisition-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
print("Acquired candidates:", report["acquired"])
