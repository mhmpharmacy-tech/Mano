"""Validate and stage the previously reviewed selection locally, never in runtime assets."""
import argparse
import hashlib
import io
import json
import re
import subprocess
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

PIN = "2a4170b9b763a0ad453bfadc4c738d7e03cbd8df9e2c413c138f4162b6b6afc0"
CATALOG = "ae9c3ceb611aac14d79939e80cccdf5376fca4c3"
SCOPE = "6220c216c50ab7848ad97031c3ad12ef84248ad7"
FLAGS = ("photoApproved", "labelVerified", "clinicalApproved", "runtimeImported", "productionDisplayAllowed")
def require(ok, message):
    if not ok:
        raise ValueError(message)
def sha(raw):
    return hashlib.sha256(raw).hexdigest()
def git(root, *args):
    return subprocess.check_output(["git", "-C", str(root), *args], text=True).strip()
def read(root, rel, expected=None):
    if expected:
        require(git(root, "hash-object", rel) == expected, "catalog or owner scope changed; reconcile first: " + rel)
    return json.loads((root / rel).read_text(encoding="utf-8"))
def install(package, root, destination=None):
    root = root.resolve()
    require(Path(git(root, "rev-parse", "--show-toplevel")).resolve() == root, "not repository root")
    require(sha(package.read_bytes()) == PIN, "archive checksum mismatch")
    catalog = read(root, "src/data/clinical-rules/unified-product-review.json", CATALOG)
    scope = read(root, "src/data/clinical-rules/owner-catalog-scope-v71.json", SCOPE)
    conflicts = {r["key"] for r in read(root, "src/data/clinical-rules/catalog-storage-brand-review.json")["identityConflicts"] if r["status"] == "unresolved"}
    items = {p["key"]: p for p in catalog["items"]}
    visible = set(items) - set(scope["excludedKeys"])
    conflicts |= {k for k,p in items.items() if p["sourceStatus"] == "conflict"}
    seen_keys, seen_hashes, selected_keys, seen_pixels = set(), set(), set(), set()
    eligible, holds, files = [], [], {}
    def signature(key):
        p = items[key]
        i = p.get("reportedIdentity") or {}
        return tuple(i.get(f) for f in ("active","form","strength"))
    with ZipFile(package) as z:
        require(len(z.namelist()) == len(set(z.namelist())) == 252 and z.testzip() is None, "invalid archive layout")
        m = json.loads(z.read("manifest.json"))
        require(m["mode"] == "private_selection_only" and all(m[f] is False for f in FLAGS), "invalid private manifest")
        require(m["catalogBlob"] == CATALOG and m["ownerScopeBlob"] == SCOPE, "unexpected scope")
        require(len(m["rows"]) == 393 and len(visible) == 538, "unexpected scope counts")
        for r in m["rows"]:
            keys = set(r["recordKeys"])
            require(keys and len(keys) == len(r["recordKeys"]) and keys <= visible and not keys & seen_keys, "invalid historical unit mapping")
            seen_keys |= keys
            require(all(r[f] is False for f in FLAGS), "approval boundary")
            s = r.get("selectedRepresentative")
            if s is None:
                continue
            k, name, digest = s["key"], s["asset"], s["sha256"]
            require(k in keys and k not in selected_keys and all(s[f] is False for f in FLAGS), "invalid selected representative")
            selected_keys.add(k)
            require(re.fullmatch(r"assets/[a-f0-9]{64}[.](png|webp|jpg|jpeg)", name) and Path(name).stem == digest, "unsafe asset path")
            raw = z.read(name)
            require(sha(raw) == digest and digest not in seen_hashes and len(raw) <= 8*1024*1024, "invalid or duplicate asset")
            seen_hashes.add(digest)
            with Image.open(io.BytesIO(raw)) as im:
                require(im.format in ("PNG","WEBP","JPEG") and list(im.size) == s["size"] and getattr(im,"n_frames",1) == 1, "invalid image")
                im.load()
                pixel_digest = sha(f"{im.width}x{im.height}:".encode() + im.convert("RGBA").tobytes())
                require(pixel_digest not in seen_pixels, "duplicate decoded image")
                seen_pixels.add(pixel_digest)
            reasons = []
            if keys & conflicts:
                reasons.append("unresolved catalog identity")
            if len(keys) > 1:
                if any(items[x]["group"] != "medicine" for x in keys) or not all(signature(k)) or any(signature(x) != signature(k) for x in keys):
                    reasons.append("historical grouping differs from exact current formulation")
            if "recall" in k:
                reasons.append("recall-related record")
            if s.get("status") == "reconstruction_preview_only":
                reasons.append("owner-approved reconstruction, not original packshot")
            if reasons:
                holds.append({"key": k, "reasons": reasons, "sha256": digest})
                continue
            # Exact reference to the representative key only; never alias other brands.
            eligible.append({"productKey": k, "asset": name, "sha256": digest, "source": s.get("source"), "historicalStatus": s["status"], "representativeOf": sorted(keys), **dict.fromkeys(FLAGS, False)})
            files[name] = raw
        require(seen_keys == visible and len(seen_hashes) == 250 and set(z.namelist()) == {"index.html","manifest.json"} | {r["selectedRepresentative"]["asset"] for r in m["rows"] if r.get("selectedRepresentative")}, "incomplete archive")
    result = {"mode":"private_local_reference_selection", "archiveSha256":PIN, "validatedSelectedImages":250, "eligiblePrivateReferences":len(eligible), "heldReferences":holds, "unselectedHistoricalUnits":143, "entries":eligible, **dict.fromkeys(FLAGS,False)}
    if destination:
        destination = destination.resolve()
        require(destination != root and not destination.is_relative_to(root), "private destination must be outside repository")
        require(not destination.exists(), "destination exists; no overwrite")
        destination.mkdir(parents=True)
        for name, raw in files.items():
            p = destination / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(raw)
        (destination / "manifest.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n", encoding="utf-8")
    return result
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive",type=Path)
    parser.add_argument("--root",type=Path,required=True)
    parser.add_argument("--private-output",type=Path)
    args = parser.parse_args()
    print(json.dumps(install(args.archive,args.root,args.private_output),ensure_ascii=False,indent=2))
