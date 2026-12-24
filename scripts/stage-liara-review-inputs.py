#!/usr/bin/env python3
"""Stage MANO's selected tracked Liara build inputs locally. No upload or deployment.

Preview: python3 scripts/stage-liara-review-inputs.py --checkout <repo> --commit <40-hex>
Apply:   add --stage <new-absolute-directory-outside-repo>
Then run scripts/verify-liara-review-inputs.py with the checkout and stage directories.
The stage list is an explicit build review allowlist, not a provider archive assertion.
"""
import argparse
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys

ALLOWED_ROOTS = {"src", "server", "public", "scripts", "independent-backend"}
ROOT_INPUTS = {
    "package.json", "package-lock.json", "index.html", "server.ts", "app.cjs",
    "tsconfig.json", "vite.config.ts", "eslint.config.js", "liara.json",
    "liara.care.json", "liara_post_build.sh",
}
REQUIRED_ROOTS = {"package.json", "package-lock.json", "index.html", "vite.config.ts", "preview/index.html"}
DENIED_DIRS = {"node_modules", "dist", "dist-care-review", "coverage", "test", "tests", "preview", "build", "web-artifacts",
               "secrets", "credentials", "backups", "archives"}
# Research experiments stay available in Git and CI, not in provider bundles.
REVIEW_ONLY_LABS = {
    "mano-before-visit-lab",
    "mano-medicine-rescue-lab",
    "mano-near-miss-lab",
    "mano-reconcile-lab",
    "mano-supply-lab",
}
DENIED_EXTENSIONS = {".key", ".pem", ".p12", ".pfx", ".jks", ".keystore", ".apk", ".aab",
                     ".sqlite", ".sqlite3", ".db", ".dump", ".zip", ".tgz", ".tar"}


def git(root, *args):
    return subprocess.check_output(["git", "-C", str(root), *args], stderr=subprocess.PIPE)


def protected(path):
    if path in {"public/.well-known/assetlinks.json", "preview/index.html"}:
        return False  # Exact Android association and Vite entry; sibling paths stay excluded.
    parts = PurePosixPath(path).parts
    if len(parts) >= 2 and parts[0] == "scripts" and parts[1] in REVIEW_ONLY_LABS:
        return True
    return (not parts or path.startswith("/") or ".." in parts or "\\" in path
            or any(part.startswith(".") or part.casefold() in DENIED_DIRS for part in parts)
            or PurePosixPath(path).suffix.casefold() in DENIED_EXTENSIONS
            or any(word in PurePosixPath(path).name.casefold()
                   for word in ("secret", "credential", "service-account", "private-key", "id_rsa"))
            or path.casefold().endswith((".keystore.base64", ".env.base64")))


def select(tracked, verified_inputs):
    required = set(verified_inputs) | REQUIRED_ROOTS
    if missing := sorted(required - tracked.keys()):
        raise ValueError(f"Required inputs not tracked: {', '.join(missing)}")
    if denied := sorted(path for path in required if protected(path)):
        raise ValueError(f"Required input violates exclusions: {', '.join(denied)}")
    chosen = sorted(path for path in tracked if not protected(path) and
                    (path in ROOT_INPUTS or PurePosixPath(path).parts[0] in ALLOWED_ROOTS or path in required))
    for path in chosen:
        mode, _, _ = tracked[path]
        if mode not in {"100644", "100755"}:
            raise ValueError(f"Non-regular input in stage: {path}")
    return chosen


def read_tree(root, commit):
    rows = git(root, "ls-tree", "-r", "-z", commit).split(b"\x00")
    out = {}
    for entry in filter(None, rows):
        meta, name = entry.split(b"\t", 1)
        mode, kind, oid = meta.decode("ascii").split()
        out[name.decode("utf-8")] = (mode, kind, oid)
    return out


def load_verifier():
    # A default dry run must not write __pycache__ into the checkout.
    sys.dont_write_bytecode = True
    name = Path(__file__).with_name("verify-liara-review-inputs.py")
    spec = spec_from_file_location("review_inputs", name)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkout", required=True, type=Path)
    parser.add_argument("--commit", required=True)
    parser.add_argument("--stage", type=Path)
    args = parser.parse_args()
    root = args.checkout.resolve(strict=True)
    if not re.fullmatch(r"[a-f0-9]{40}", args.commit):
        raise ValueError("--commit must be the full lowercase Git SHA")
    if Path(git(root, "rev-parse", "--show-toplevel").decode().strip()).resolve() != root:
        raise ValueError("--checkout must be the repository root")
    if git(root, "rev-parse", "HEAD").decode().strip() != args.commit:
        raise ValueError("Check out the specified commit before staging")
    if git(root, "status", "--porcelain", "--untracked-files=no"):
        raise ValueError("Tracked checkout files must be unchanged")
    tracked = read_tree(root, args.commit)
    verifier = load_verifier()
    inputs = verifier.inventory(root)  # reads only tracked provenance from the pinned checkout
    selected = select(tracked, inputs)
    report = {"sourceCommit": args.commit, "reviewOnly": True, "providerVerified": False,
              "fileCount": len(selected), "selected": selected}
    if args.stage:
        stage = args.stage.resolve()
        if not args.stage.is_absolute() or stage.is_relative_to(root) or root.is_relative_to(stage):
            raise ValueError("--stage must be a new absolute directory outside the checkout")
        stage.mkdir(parents=False, exist_ok=False)
        for path in selected:
            mode, kind, oid = tracked[path]
            if kind != "blob":
                raise ValueError(f"Not a regular Git blob: {path}")
            target = verifier.resolve_inside(stage, path)
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open("xb") as stream:
                stream.write(git(root, "cat-file", "blob", oid))
            target.chmod(0o755 if mode == "100755" else 0o644)
        report["inputParity"] = verifier.verify(root, stage)
        if not report["inputParity"]["ok"]:
            print(json.dumps(report, indent=2))
            return 1
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError) as error:
        print(f"Review stage rejected: {error}", file=sys.stderr)
        raise SystemExit(2)
