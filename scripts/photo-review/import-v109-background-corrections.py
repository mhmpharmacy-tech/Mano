"""Install the exact V109 superseding owner-authorized private review archive; no public or clinical approvals."""
import argparse, hashlib, io, json, re, subprocess, tempfile, shutil
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
PIN="49dd2d68b923785cc059a7743a86e928df49ac197b753a2ba24bc293e7ac6590"
FOLDER=Path("docs/review/packshots/20261208-v109private")
FLAGS=("photoApproved","labelVerified","clinicalApproved","runtimeImported","productionDisplayAllowed")
def need(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def load(p): return json.loads(p.read_text(encoding="utf-8"))
def git(root,*args): return subprocess.check_output(["git","-C",str(root),*args],text=True).strip()
def stage(package,root,write=False):
    root=root.resolve()
    need(Path(git(root,"rev-parse","--show-toplevel")).resolve()==root,"not repository root")
    need(package.stat().st_size==291314 and sha(package.read_bytes())==PIN,"archive mismatch")
    products=load(root/"src/data/clinical-rules/unified-product-review.json")["items"]
    keys={p["key"]:p for p in products}
    need(len(keys)==len(products),"duplicate catalog identity")
    scope=load(root/"src/data/clinical-rules/owner-catalog-scope-v71.json")
    excluded=set(scope["excludedKeys"])
    conflicts={r["key"] for r in load(root/"src/data/clinical-rules/catalog-storage-brand-review.json")["identityConflicts"]}
    existing_keys=set();existing_hashes=set();parent=root/FOLDER.parent
    for path in parent.glob("*/manifest.json"):
        for r in load(path)["entries"]:
            if r.get("productKey"):existing_keys.add(r["productKey"])
            if r.get("sha256"):existing_hashes.add(r["sha256"])
    for name,field,prefix in (("family-reference-photos.json","entries","family:"),("family-photo-library.json","entries","family:"),("family-photo-candidates.json","candidates","family:"),("photo-approvals.json","approved","base:"),("photo-candidates.json","candidates","base:")):
        for r in load(root/"src/data/catalog-review"/name)[field]:
            if r.get("id"):existing_keys.add(prefix+r["id"])
            if r.get("sha256"):existing_hashes.add(r["sha256"])
    expected={'family:farabiotic-ramnoflor-sachet-10':(810,810),'family:farabiotic-atoflor-drops-5':(670,670)}
    entries=[];payload={};seen=set();seenkeys=set();groups=set();skipped=[]
    with ZipFile(package) as z:
        m=json.loads(z.read("manifest.json"))
        need(m["stage"]=="V109" and m["mode"]=="private_bulk_packshot_review_only" and len(m["entries"])==2,"manifest")
        names=["assets/"+r["file"] for r in m["entries"]]+[r["originalFile"] for r in m["entries"]]+["manifest.json"]
        need(len(z.namelist())==len(set(names))==5 and set(z.namelist())==set(names) and z.testzip() is None,"archive contents")
        for r in m["entries"]:
            k=r["productKey"];name=r["file"];digest=r["sha256"]
            need(k in expected and k in keys and k not in excluded and k not in conflicts and k not in seenkeys,"invalid or conflicting key: "+k)
            p=keys[k]
            need(p.get("sourceStatus")!="conflict","source identity conflict: "+k)
            i=p.get("reportedIdentity") or {}
            group=(i.get("active"),i.get("form")) if p.get("group")=="medicine" else (k,)
            need(all(group) and group not in groups,"duplicate compact card: "+k)
            need(re.fullmatch(r"(base|family)--[a-z0-9_-]+\.(webp|jpg|jpeg|png)",name) and name.rsplit(".",1)[0]==k.replace(":","--"),"unsafe image path")
            need(r["origin"]=="processed_source_candidate" and r["processingMethod"]=="background_isolation_only" and "representativeFor" not in r and r["visualMatchApproved"] is True and all(r[x] is False for x in FLAGS),"approval boundary")
            need(name.endswith(".png") and r["originalFile"]=="originals/"+k.replace(":","--")+".webp","invalid original path")
            original=z.read(r["originalFile"]);need(sha(original)==r["originalSha256"] and r["originalSha256"]!=digest,"original integrity")
            with Image.open(io.BytesIO(original)) as original_image:
                need(original_image.format=="WEBP" and getattr(original_image,"n_frames",1)==1,"source format");original_image.load()
            raw=z.read("assets/"+name)
            need(sha(raw)==digest and digest not in seen and len(raw)<=2*1024*1024,"asset integrity")
            with Image.open(io.BytesIO(raw)) as im:
                need(im.format=="PNG" and im.size==(r["width"],r["height"])==expected[k] and min(im.size)>=250 and max(im.size)<=4096 and getattr(im,"n_frames",1)==1,"image geometry")
                im.load()
            seen.add(digest);seenkeys.add(k);groups.add(group)
            if k in existing_keys or digest in existing_hashes or r["originalSha256"] in existing_hashes:
                skipped.append(k);continue
            entries.append({k:v for k,v in r.items() if k!="originalFile"});payload[name]=raw
    result=dict(schemaVersion=1,mode="private_bulk_packshot_review_only",stage="V109",packageSha256=PIN,entries=entries,existingReferencesRetained=skipped)
    if not write:return result
    dest=root/FOLDER
    need(not dest.exists() and not dest.is_symlink(),"destination exists")
    need(parent.is_dir() and not parent.is_symlink() and parent.resolve().is_relative_to(root),"unsafe destination")
    need(not git(root,"ls-files","--",str(FOLDER)),"destination tracked")
    need(subprocess.run(["git","-C",str(root),"check-ignore","-q",str(FOLDER/"manifest.json")]).returncode==0,"destination not ignored")
    tmp=Path(tempfile.mkdtemp(prefix=".v109private-",dir=parent))
    try:
        for name,raw in payload.items():(tmp/name).write_bytes(raw)
        (tmp/"manifest.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        need(not dest.exists(),"destination appeared")
        tmp.rename(dest)
    finally:
        if tmp.exists():shutil.rmtree(tmp)
    return result
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("package",type=Path)
    p.add_argument("--root",type=Path,default=ROOT)
    p.add_argument("--stage-local",action="store_true")
    a=p.parse_args()
    r=stage(a.package,a.root,a.stage_local)
    print(json.dumps(dict(validated=2,eligible=len(r["entries"]),staged=a.stage_local,existingReferencesRetained=r["existingReferencesRetained"],clinicalApproved=0,publicationApproved=0),ensure_ascii=False,indent=2))
