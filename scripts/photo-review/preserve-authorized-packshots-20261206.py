#!/usr/bin/env python3
"""Preserve four owner-authorized review references from two exact prior archives.
No application image manifest, identity, approval, or deploy operation is performed.
"""
import hashlib
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
LEDGER = ROOT / "docs/review/packshot-owner-permission-20261206.json"
OUT = ROOT / "docs/review/packshots/20261206"
EXPECTED = {
    15845813965: "d885cbc9b0b462035ca216ec9eed204118b5d8b469842e46faa308da30072fbb",
    15851304403: "eadc10f3162d64c896bd14ab8e739530f1e571f644b07cd7f00fdf91b503de48",
}

def digest(b):
    return hashlib.sha256(b).hexdigest()

def require(condition, reason):
    if not condition:
        raise ValueError(reason)

def run(inbox):
    ledger = json.loads(LEDGER.read_text(encoding="utf-8"))
    require(ledger["permission"]["status"] == "owner_attested" and ledger["mode"] == "review_only", "permission ledger mismatch")
    require(len(ledger["initialPreservation"]) == 4, "expected four references")
    priority = json.loads((ROOT / "docs/review/iran-packshot-priority-20261204.json").read_text(encoding="utf-8"))
    refs = {r["productKey"]:r["visualEvidence"] for r in priority["items"] if "visualEvidence" in r}
    payload = {}
    manifest = []
    for row in ledger["initialPreservation"]:
        key = row["productKey"]
        pid = key.split(":",1)[1]
        require(pid in {"bsk-liposofer-forte-30","chymublock-kimazi-5","chymublock-kimazi-10","vivakids-multivitamin-drops-30"}, "unexpected product")
        aid = row["artifactId"]
        arc = (inbox / (str(aid)+".zip")).read_bytes()
        require(digest(arc) == EXPECTED[aid], "archive checksum mismatch")
        with ZipFile(io.BytesIO(arc)) as z:
            info = z.getinfo(row["originalMember"])
            require(20 < info.file_size < 1024*1024, "invalid image size")
            source = z.read(info)
        evidence = refs[key]
        require(evidence["originalAcquired"] is True and evidence["originalVisuallyInspected"] is True and digest(source) == row["sha256"] == evidence["originalSha256"], "reference hash mismatch")
        require(row["crop"] == evidence.get("cropXYXY"), "crop mismatch")
        with Image.open(io.BytesIO(source)) as im:
            im.load()
            if row["crop"] is not None:
                image = im.crop(tuple(row["crop"]))
            else:
                image = im.copy()
            require(image.width == evidence["width"] and image.height == evidence["height"], "candidate dimensions mismatch")
            if im.format == "WEBP" and row["crop"] is None:
                output = source
            else:
                buf = io.BytesIO()
                image.save(buf, format="WEBP", lossless=True, exact=True)
                output = buf.getvalue()
            with Image.open(io.BytesIO(output)) as checked:
                require(checked.format == "WEBP" and checked.size == image.size, "invalid output")
                require(checked.convert("RGBA").tobytes() == image.convert("RGBA").tobytes(), "pixel alteration")
        filename = pid + ".webp"
        require(filename not in payload, "duplicate candidate")
        payload[filename] = output
        manifest.append({"productKey":key,"file":filename,"sha256":digest(output),"originalSha256":digest(source),"sourceImageUrl":evidence["imageUrl"],"artifactId":aid,"cropXYXY":row["crop"],"width":image.width,"height":image.height,"reusePermission":"owner_attested","photoApproved":False,"labelVerified":False,"clinicalApproved":False,"runtimeImported":False})
    require(len({x["sha256"] for x in manifest}) == 4, "duplicate candidate bytes")
    require(not OUT.exists(), "refusing to overwrite preserved references")
    OUT.mkdir(parents=True)
    for name, content in payload.items():
        (OUT / name).write_bytes(content)
    (OUT / "manifest.json").write_text(json.dumps({"schemaVersion":1,"mode":"review_only","entries":manifest},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Four exact reference files preserved; no runtime imports or approvals.")

if __name__ == "__main__":
    run(Path(sys.argv[1]))
