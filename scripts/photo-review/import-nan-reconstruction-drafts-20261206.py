"""Validate and import two or three checksum-pinned local NAN drafts for review only."""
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
EXPECTED_V2 = {**EXPECTED, "nan-expertpro-lf.png": ("family:nan-expertpro-lf", "9d74080eccf53ca83fd9c3c89cd733e91bc3d59de2fde42921bb0d914ed6b7d6", "https://www.nestle.ir/fa/brands/nan-lf")}
V2_ARCHIVE_SHA256 = "b096f37ebc00f2aea3e731e2a64d0c35349efd337b23197b4f0784d9852d9790"
VERIFIED_LOCAL_ARCHIVE_SHA256 = "4ef99d1946b1c67bc103773aed7a8bc6cfda3053c227dcefadaad24b54bf5d2f"
FLAGS = ("photoApproved", "labelVerified", "clinicalApproved", "runtimeImported")

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def validate(path):
    require(0 < path.stat().st_size <= 6_000_000, "invalid archive size")
    with ZipFile(path) as archive:
        require(all(0 < i.file_size <= 2_000_000 for i in archive.infolist()), "oversized or empty archive member")
        require(archive.namelist().count("manifest.json") == 1, "invalid manifest count")
        manifest = json.loads(archive.read("manifest.json"))
        version = manifest["schemaVersion"]
        require(version in (1, 2) and manifest["mode"] == "reconstructed_draft_review_only", "invalid review mode")
        expected = EXPECTED if version == 1 else EXPECTED_V2
        if version == 2:
            require(sha(path.read_bytes()) in (V2_ARCHIVE_SHA256, VERIFIED_LOCAL_ARCHIVE_SHA256), "v2 archive checksum mismatch")
        require(sorted(archive.namelist()) == sorted(["manifest.json", *expected]), "unexpected ZIP members")
        rows = manifest["entries"]
        require(len(rows) == len(expected) and {r["file"] for r in rows} == set(expected), "unexpected image entries")
        payload = {}
        for r in rows:
            name = r["file"]
            key, digest, source = expected[name]
            b = archive.read(name)
            require((r["productKey"], r["sha256"], r["sourcePage"]) == (key, digest, source), "provenance mismatch")
            require(r["kind"] == "ai_reconstruction" and all(r[k] is False for k in FLAGS), "approval boundary violated")
            size = (1254, 1254) if name == "nan-expertpro-lf.png" else (1024, 1024)
            if name == "nan-expertpro-lf.png":
                require(r["sourceLibraryFilename"] == "NAN Lactose Free Formula Tin Render.png", "unexpected LF source file")
            else:
                require(r["sourceGeneration"] == "819ae53a-ffce-446a-ba0a-62f7adbbbf59", "unexpected generation")
            require(sha(b) == digest and (r["width"], r["height"]) == size, "image hash or size mismatch")
            with Image.open(io.BytesIO(b)) as img:
                require(img.format == "PNG" and img.size == size and img.mode == "RGBA", "invalid image format")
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
    print(f"Validated {len(payload)} AI reconstruction drafts; no runtime or clinical approval.")
if __name__ == "__main__":
    main()
