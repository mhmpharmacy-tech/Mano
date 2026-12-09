"""Install the checksum-pinned private reference transfer locally; no public assets."""
import argparse
import hashlib
import io
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

PIN = "227d7a9148bc7117ce469315ea48689bd870960f7f6217b62a2bbff8971e0e4e"
SOURCE = "2a4170b9b763a0ad453bfadc4c738d7e03cbd8df9e2c413c138f4162b6b6afc0"
CATALOG = "ae9c3ceb611aac14d79939e80cccdf5376fca4c3"
SCOPE = "6220c216c50ab7848ad97031c3ad12ef84248ad7"
COUNT = 242
HELD_COUNT = 8
FOLDER = Path("docs/review/packshots/20261209-selectedprivate")
MODE = "private_selected_reference_review_only"
FLAGS = ("photoApproved","labelVerified","clinicalApproved","runtimeImported","productionDisplayAllowed")
HOLD_KEYS = {"base:biogaia-drops","base:supramil-2","base:nan-ha-1","base:bebelac-3","base:aptamil-pepti-1"}

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def git(root, *args):
    return subprocess.check_output(["git","-C",str(root),*args],text=True).strip()

def read(root, rel, pin=None):
    if pin:
        require(git(root,"hash-object",str(rel)) == pin, "source changed: "+str(rel))
    p = root / rel
    require(p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(root), "unsafe source path")
    return json.loads(p.read_text(encoding="utf-8"))

def flags_false(row):
    return all(row.get(f) is False for f in FLAGS)

def existing_references(root):
    keys, hashes = set(), set()
    for name, field, origin, folder in (
        ("photo-approvals.json","approved","base","photos"),
        ("photo-candidates.json","candidates","base","candidate-photos"),
        ("family-photo-library.json","entries","family","family-photos"),
        ("family-photo-candidates.json","candidates","family","family-candidate-photos"),
        ("family-reference-photos.json","entries","family","family-reference-photos"),
    ):
        for r in read(root,Path("src/data/catalog-review")/name)[field]:
            p = root/"src/data/catalog-review"/folder/r["category"]/(r["id"]+".webp")
            require(p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(root) and sha(p.read_bytes())==r["sha256"], "existing asset is missing or changed")
            keys.add(origin+":"+r["id"])
            hashes.add(r["sha256"])
    for mf in (root/FOLDER.parent).glob("*/manifest.json"):
        if mf.parent == root/FOLDER:
            continue
        for r in read(root,mf.relative_to(root))["entries"]:
            require(Path(r["file"]).name==r["file"], "unsafe existing archive path")
            p=mf.parent/r["file"]
            require(p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(root) and sha(p.read_bytes())==r["sha256"], "existing archive asset is missing or changed")
            if r.get("productKey"):
                keys.add(r["productKey"])
            hashes.add(r["sha256"])
    return keys, hashes

def stage(package, root, write=False):
    root=root.resolve()
    require(Path(git(root,"rev-parse","--show-toplevel")).resolve()==root,"not repository root")
    require(sha(package.read_bytes())==PIN,"archive checksum mismatch")
    catalog=read(root,Path("src/data/clinical-rules/unified-product-review.json"),CATALOG)
    scope=read(root,Path("src/data/clinical-rules/owner-catalog-scope-v71.json"),SCOPE)
    items={p["key"]:p for p in catalog["items"]}
    visible=set(items)-set(scope["excludedKeys"])
    registry=read(root,Path("src/data/clinical-rules/catalog-storage-brand-review.json"))
    require(registry["schemaVersion"]==1 and registry["mode"]=="review_only","invalid conflict registry")
    conflicts={r["key"] for r in registry["identityConflicts"] if r["status"]=="unresolved"}
    require(conflicts<=set(items),"unknown conflict key")
    conflicts|={k for k,p in items.items() if p["sourceStatus"]=="conflict"}
    blocked={r["sha256"] for r in read(root,Path("src/data/catalog-review/photo-exclusions.json"))["blocked"]}
    dest=root/FOLDER
    require(dest.parent.is_dir() and not dest.parent.is_symlink() and dest.parent.resolve()==dest.parent,"unsafe review parent")
    require(not dest.exists() and not dest.is_symlink(),"private overlay already exists; no overwrite")
    require(not git(root,"ls-files","--",str(FOLDER)),"target contains tracked files")
    require(subprocess.run(["git","-C",str(root),"check-ignore","-q",str(FOLDER/"manifest.json")]).returncode==0,"target not ignored")
    old_keys, old_hashes=existing_references(root)
    seen_keys, seen_hashes, seen_pixels, seen_groups=set(),set(),set(),set()
    keep, skipped, files=[],[],{}
    def sig(k):
        return tuple((items[k].get("reportedIdentity") or {}).get(f) for f in ("active","form","strength"))
    with ZipFile(package) as z:
        require(len(z.namelist())==len(set(z.namelist()))==COUNT+1 and z.testzip() is None,"invalid archive layout")
        m=json.loads(z.read("manifest.json"))
        require(m["schemaVersion"]==1 and m["mode"]==MODE and flags_false(m),"invalid review manifest")
        require(m["sourceArchiveSha256"]==SOURCE and m["catalogBlob"]==CATALOG and m["ownerScopeBlob"]==SCOPE,"source pin mismatch")
        require(m["sourceSelected"]==COUNT+HELD_COUNT and len(m["entries"])==COUNT and len(m["held"])==HELD_COUNT,"coverage mismatch")
        expected={"manifest.json"}
        for r in m["entries"]:
            k, name, digest=r["productKey"], r["file"], r["sha256"]
            group=set(r["representativeOf"])
            require(flags_false(r) and "representativeFor" not in r and k in group and group<=visible and not group&seen_groups and len(group)==len(r["representativeOf"]),"unsafe product mapping")
            seen_groups|=group
            require(not group&conflicts and not group&HOLD_KEYS and all("recall" not in x for x in group),"held or conflicting product")
            if len(group)>1:
                require(all(items[x]["group"]=="medicine" and sig(x)==sig(k) for x in group) and all(sig(k)),"formulation mismatch")
            require((r["origin"],r["historicalStatus"]) in {("historical_visual_match_private","historical_visual_match"),("owner_approved_processed_preview","owner_preview_only")},"invalid reference origin")
            require(k not in seen_keys and digest not in seen_hashes and digest not in blocked and re.fullmatch(r"[a-f0-9]{64}[.](webp|png|jpg|jpeg)",name) and Path(name).stem==digest,"unsafe or duplicate asset")
            require(re.fullmatch(r"[a-f0-9]{64}",r["sourceArchiveSha256"]),"missing archive provenance")
            seen_keys.add(k);seen_hashes.add(digest);expected.add(name)
            raw=z.read(name)
            require(sha(raw)==digest and len(raw)<=8*1024*1024,"asset checksum mismatch")
            with Image.open(io.BytesIO(raw)) as im:
                require(im.format in ("PNG","WEBP","JPEG") and im.size==(r["width"],r["height"]) and 250<=min(im.size)<=max(im.size)<=4096 and getattr(im,"n_frames",1)==1,"invalid image")
                im.load()
                pixel=sha(f"{im.width}x{im.height}:".encode()+im.convert("RGBA").tobytes())
                require(pixel not in seen_pixels,"duplicate decoded image")
                seen_pixels.add(pixel)
            if group&old_keys or digest in old_hashes:
                skipped.append(k)
                continue
            keep.append(r);files[name]=raw
        require(set(z.namelist())==expected and len(seen_keys)==COUNT,"unexpected archive members")
    result={**m,"entries":keep,"installedFromArchiveSha256":PIN,"alreadyPreserved":skipped}
    if write:
        gitdir=Path(git(root,"rev-parse","--path-format=absolute","--git-dir"))
        work=Path(tempfile.mkdtemp(prefix="mano-selected-",dir=gitdir))
        try:
            for name,raw in files.items():
                (work/name).write_bytes(raw)
            (work/"manifest.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
            require(not dest.exists() and not dest.is_symlink(),"destination appeared")
            work.rename(dest)
        finally:
            if work.exists():
                shutil.rmtree(work)
    return {"validatedImages":COUNT,"heldImages":HELD_COUNT,"eligiblePrivateReferences":len(keep),"existingReferencesRetained":skipped,"staged":write,**dict.fromkeys(FLAGS,False)}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive",type=Path)
    p.add_argument("--root",type=Path,required=True)
    p.add_argument("--stage-local",action="store_true")
    a=p.parse_args()
    print(json.dumps(stage(a.archive,a.root,a.stage_local),ensure_ascii=False,indent=2))
