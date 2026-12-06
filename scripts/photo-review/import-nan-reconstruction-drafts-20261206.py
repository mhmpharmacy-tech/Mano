"""Validate and import the two local MANO NAN reconstruction drafts for review only."""
import argparse, hashlib, io, json
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/review/reconstructed-packshots/20261206-nan"
EXPECTED = {
    "nan-ar-iran-370.png": ("family:nan-ar-iran-370", "94456b7b73fdd7a6466764e732ca2a182dbb90eb3a8045998cf3b62f36aa38d8", "https://www.nestle.ir/fa/brands/nan-ar"),
    "nan-comfort.png": ("family:nan-comfort", "e567bf65f89e960224e3eed99534740844d49620fde64305476123ecf7ccdc84", "https://www.nestle.ir/fa/brands/nan-comfort"),
}
FLAGS = ("photoApproved", "labelVerified", "clinicalApproved", "runtimeImported")

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def validate(path):
    with ZipFile(path) as archive:
        require(sorted(archive.namelist()) == sorted(["manifest.json", *EXPECTED]), "unexpected ZIP members")
        require(all(0 < i.file_size <= 2_000_000 for i in archive.infolist()), "oversized or empty archive member")
        manifest = json.loads(archive.read("manifest.json"))
        rows = manifest["entries"]
        require(manifest["schemaVersion"] == 1 and manifest["mode"] == "reconstructed_draft_review_only", "invalid review mode")
        require(len(rows) == 2 and {r["file"] for r in rows} == set(EXPECTED), "unexpected image entries")
        payload = {}
        for r in rows:
            name = r["file"]
            key, digest, source = EXPECTED[name]
            b = archive.read(name)
            require((r["productKey"], r["sha256"], r["sourcePage"]) == (key, digest, source), "provenance mismatch")
            require(r["kind"] == "ai_reconstruction" and all(r[k] is False for k in FLAGS), "approval boundary violated")
            require(r["sourceGeneration"] == "819ae53a-ffce-446a-ba0a-62f7adbbbf59", "unexpected generation")
            require(sha(b) == digest and (r["width"], r["height"]) == (1024, 1024), "image hash or size mismatch")
            with Image.open(io.BytesIO(b)) as img:
                require(img.format == "PNG" and img.size == (1024, 1024) and img.mode == "RGBA", "invalid image format")
                img.load()
                require(img.getchannel("A").getextrema()[0] == 0, "missing transparency")
            payload[name] = b
        return manifest, payload

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--import-review", action="store_true", help="Write exact files only to the non-runtime review folder")
    args = parser.parse_args()
    manifest, payload = validate(args.archive)
    if args.import_review:
        require(not OUT.exists(), "refusing to overwrite an existing review directory")
        OUT.mkdir(parents=True, exist_ok=False)
        for name, b in payload.items():
            (OUT / name).write_bytes(b)
        (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print("Validated two AI reconstruction drafts; no runtime or clinical approval.")
if __name__ == "__main__":
    main()
