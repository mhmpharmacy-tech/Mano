"""Export only tracked inputs needed for an offline V8 importer integration test.
No private archive or runtime credentials are included."""
import hashlib, json, subprocess, sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT=Path(__file__).resolve().parents[2]
def need(ok,msg):
    if not ok: raise ValueError(msg)
def export(out):
    tracked=set(subprocess.check_output(["git","ls-files","-z"],cwd=ROOT).decode().split("\0"))
    paths={".gitignore","src/data/clinical-rules/unified-product-review.json",
           "scripts/photo-review/import-v8-private-review.py",
           "scripts/photo-review/test-import-v8-private-review.py"}
    prefix=Path("src/data/catalog-review")
    def read(rel):
        need(rel in tracked,"not a tracked registry input")
        p=ROOT/rel
        need(p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(ROOT),"unsafe source")
        return p.read_bytes()
    for file,field,folder in (
        ("photo-approvals.json","approved","photos"),
        ("family-photo-library.json","entries","family-photos"),
        ("photo-candidates.json","candidates","candidate-photos"),
        ("family-photo-candidates.json","candidates","family-candidate-photos"),
        ("family-reference-photos.json","entries","family-reference-photos")):
        rel=(prefix/file).as_posix()
        paths.add(rel)
        for row in json.loads(read(rel))[field]:
            rel_img=(prefix/folder/row["category"]/(row["id"]+".webp")).as_posix()
            need(hashlib.sha256(read(rel_img)).hexdigest()==row["sha256"],"registered image hash mismatch")
            paths.add(rel_img)
    for rel in sorted(tracked):
        p=Path(rel)
        if p.name!="manifest.json" or len(p.parts)!=5 or p.parts[:3]!=("docs","review","packshots"):continue
        need(p.parent.name!="20261206-bulkprivate","private overlay must not be tracked")
        paths.add(rel)
        for row in json.loads(read(rel))["entries"]:
            need(Path(row["file"]).name==row["file"],"unsafe registered path")
            img=(p.parent/row["file"]).as_posix()
            need(hashlib.sha256(read(img)).hexdigest()==row["sha256"],"registered archive hash mismatch")
            paths.add(img)
    revision=subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip()
    inventory={p:hashlib.sha256(read(p)).hexdigest() for p in sorted(paths)}
    out.parent.mkdir(parents=True,exist_ok=True)
    with ZipFile(out,"w",ZIP_DEFLATED) as z:
        for p in sorted(paths): z.writestr(p,read(p))
        z.writestr("fixture-inventory.json",json.dumps({"sourceCommit":revision,"mode":"tracked_inputs_only","sha256":inventory},indent=2)+"\n")
    with ZipFile(out) as z:
        need(z.testzip() is None and len(z.namelist())==len(paths)+1,"fixture archive integrity")
        need(all(hashlib.sha256(z.read(p)).hexdigest()==h for p,h in inventory.items()),"fixture archive hash mismatch")
    print(f"Exported {len(paths)} tracked files for offline integration testing")
if __name__=="__main__": export(Path(sys.argv[1]).resolve())
