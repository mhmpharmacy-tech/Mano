"""Validate and stage V83 review packshots privately; no runtime or publication approval."""
import argparse, hashlib, io, json, shutil, subprocess, tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
PIN="acc7becbd6736eaf53dbcd721d46c82e8434480bc73651c4e50c3e0bcfa2c1e4"
FOLDER=Path("docs/review/packshots/20261207-v83private")
EXPECTED={"family--adwikid-alhavi.png":"family:adwikid-alhavi","family--kidofast-alhavi-120.png":"family:kidofast-alhavi-120","mahbaflu-75.png":"family:mahbaflu-75","metromax-preview.png":"family:metromax-tehranchemie","salbutrex-jaber-mdi.png":"family:salbutamol-jaber-mdi-200","parakid-suspension-preview.png":None}
def need(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def stage(package,root,write=False):
    need(package.stat().st_size==1980371 and sha(package.read_bytes())==PIN,"archive mismatch")
    keys={p["key"] for p in json.loads((root/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    need(all(k is None or k in keys for k in EXPECTED.values()),"catalog key absent")
    payload={}; entries=[]; seen=set()
    with ZipFile(package) as z:
        need(len(z.namelist())==7 and set(z.namelist())==set(EXPECTED)|{"manifest.json"} and z.testzip() is None,"archive contents")
        m=json.loads(z.read("manifest.json"))
        need(m["stage"]=="V83" and len(m["entries"])==6,"manifest")
        for row in m["entries"]:
            name=row["file"]; k=row.get("key")
            need(name in EXPECTED and name not in payload and EXPECTED[name]==k,"identity mismatch")
            raw=z.read(name); digest=sha(raw)
            need(digest==row["sha256"] and digest not in seen,"file hash")
            need(row["ownerVisualApproved"] is True and row["publicationApproved"] is False and row["clinicalApproved"] is False,"approval boundary")
            with Image.open(io.BytesIO(raw)) as im:
                need(im.format=="PNG" and im.size==(800,800) and getattr(im,"n_frames",1)==1,"image format")
                im.load()
            payload[name]=raw;seen.add(digest)
            entries.append(dict(productKey=k,proposedKey="family:parakid-alhavi-susp-120" if k is None else None,file=name,sha256=digest,width=800,height=800,origin=row["origin"],ownerVisualApproved=True,photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False))
    manifest=dict(schemaVersion=1,mode="private_bulk_packshot_review_only",packageSha256=PIN,entries=entries,pending=m["pending"])
    if not write:return manifest
    dest=root/FOLDER
    need(not dest.exists() and not dest.is_symlink(),"refusing overwrite")
    need(subprocess.run(["git","check-ignore","-q",str(FOLDER/"manifest.json")],cwd=root).returncode==0,"overlay not ignored")
    need(not subprocess.check_output(["git","ls-files","--",str(FOLDER)],cwd=root).strip(),"overlay tracked")
    parent=dest.parent
    need(parent.is_dir() and not parent.is_symlink() and parent.resolve().is_relative_to(root.resolve()),"unsafe destination")
    tmp=Path(tempfile.mkdtemp(prefix=".v83private-",dir=parent))
    try:
        for name,raw in payload.items():(tmp/name).write_bytes(raw)
        (tmp/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        need(not dest.exists(),"destination appeared")
        tmp.rename(dest)
    finally:
        if tmp.exists():shutil.rmtree(tmp)
    return manifest
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("package",type=Path);p.add_argument("--stage-local",action="store_true");a=p.parse_args()
    print(json.dumps(stage(a.package,ROOT,a.stage_local),ensure_ascii=False,indent=2))
