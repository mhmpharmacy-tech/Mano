"""Install the exact V16 private display archive into an ignored local checkout.
Never publish the archive; no approval flags are changed. Requires Pillow.
"""
import argparse
import hashlib
import io
import json
import re
import shutil
import stat
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

PREFIX = "docs/review/packshots/20261212-v16display"
PIN = "b1d85f3648e446e3ec65d5668871b9030eb96b333551a642094d88cfeeb92af1"
FLAGS = ("photoApproved", "labelVerified", "clinicalApproved", "runtimeImported", "productionDisplayAllowed")
ORIGINS = {"v16_selected_private_reference", "v16_owner_approved_illustration"}
EXTRA = {"MANO_PRIVATE_INSTALL_README.txt", "MANO_PRIVATE_INSTALL_AUDIT.json"}
def require(ok, message):
    if not ok:
        raise ValueError(message)
def sha(data):
    return hashlib.sha256(data).hexdigest()
def git(root, *args):
    return subprocess.check_output(["git", "-C", str(root), *args], text=True).strip()
def verify(archive):
    with ZipFile(archive) as z:
        names = z.namelist()
        require(len(names) == len(set(names)) == 281, "archive member count")
        for info in z.infolist():
            require(not info.is_dir() and not stat.S_ISLNK(info.external_attr >> 16), "unsafe member")
            require(info.file_size <= 4 * 1024 * 1024, "member too large")
        raw = z.read(PREFIX + "/manifest.json")
        require(sha(raw) == PIN, "manifest checksum")
        m = json.loads(raw)
        require(m["schemaVersion"] == 1 and m["mode"] == "v16_private_display_only" and all(m.get(f) is False for f in FLAGS), "manifest mode")
        require(len(m["entries"]) == 278, "entry count")
        expected = {PREFIX + "/manifest.json"} | EXTRA
        files = {"manifest.json": raw}
        keys, hashes, pixels = set(), set(), set()
        origins = dict.fromkeys(ORIGINS, 0)
        for r in m["entries"]:
            key, digest, name = r["productKey"], r["sha256"], r["file"]
            require(isinstance(key, str) and key not in keys and "representativeFor" not in r and all(r.get(f) is False for f in FLAGS), "entry policy")
            require(re.fullmatch(r"[a-f0-9]{64}", digest) and digest not in hashes and re.fullmatch(digest + r"[.](webp|jpg|png)", name), "entry hash/path")
            require(r["origin"] in ORIGINS, "origin")
            expected.add(PREFIX + "/" + name)
            raw_image = z.read(PREFIX + "/" + name)
            require(sha(raw_image) == digest, "image checksum")
            with Image.open(io.BytesIO(raw_image)) as im:
                fmt = {"jpg":"JPEG","png":"PNG","webp":"WEBP"}[name.rsplit(".",1)[1]]
                require(im.format == fmt and im.size == (r["width"],r["height"]) and all(250 <= d <= 4096 for d in im.size) and getattr(im, "n_frames", 1) == 1, "image geometry/format")
                im.load()
                pixel = sha(im.convert("RGBA").tobytes())
                require(pixel not in pixels, "duplicate decoded image")
                pixels.add(pixel)
            keys.add(key); hashes.add(digest); origins[r["origin"]] += 1
            files[name] = raw_image
        require(set(names) == expected and z.testzip() is None, "unexpected or corrupt members")
        require(origins == {"v16_selected_private_reference":274,"v16_owner_approved_illustration":4}, "origin counts")
        return files
def install(archive, root, apply=False):
    root = root.resolve()
    require(Path(git(root, "rev-parse", "--show-toplevel")).resolve() == root, "checkout root required")
    target = root / PREFIX
    require(target.parent.is_dir() and target.parent.resolve() == target.parent, "unsafe target parent")
    require(git(root, "check-ignore", "--no-index", PREFIX + "/manifest.json"), "target is not Git-ignored")
    require(not git(root, "ls-files", "--", PREFIX), "tracked target forbidden")
    require(not target.exists() and not target.is_symlink(), "target already exists; no overwrite")
    files = verify(archive)
    if apply:
        stage = Path(tempfile.mkdtemp(prefix=".v16display-", dir=target.parent))
        try:
            require(git(root, "check-ignore", "--no-index", str(stage.relative_to(root)) + "/manifest.json"), "staging is not Git-ignored")
            for name, data in files.items():
                (stage / name).write_bytes(data)
            require(not target.exists() and not target.is_symlink(), "target already exists")
            stage.rename(target)
        finally:
            if stage.exists():
                shutil.rmtree(stage)
    return {"verifiedImages":len(files)-1,"installed":apply,"productionDisplayAllowed":False,"target":PREFIX}
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    print(json.dumps(install(args.archive,args.root,args.apply)))
if __name__ == "__main__":
    main()
