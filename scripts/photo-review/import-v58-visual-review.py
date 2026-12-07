"""Import only the 18 V58 visual-match decisions into an ignored internal-review overlay."""
import argparse, hashlib, importlib.util, io, json, re, shutil, subprocess, tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
PIN = "9c0423027ac2b3affe4143ce92fede67d0e481234fee5908df1216492d2f6759"
FOLDER = Path("docs/review/packshots/20261206-v58private")
FLAGS = ("photoApproved","labelVerified","clinicalApproved","runtimeImported","productionDisplayAllowed")
def need(ok, msg):
    if not ok: raise ValueError(msg)
def sha(raw): return hashlib.sha256(raw).hexdigest()
def load(path): return json.loads(path.read_text(encoding="utf-8"))
def norm(s): return str(s or "").replace("\u200c","").strip()
def group(p):
    i=p.get("reportedIdentity") or {}
    if p.get("group",p.get("category"))=="medicine":
        fields=tuple(i.get(k) for k in ("active","form","strength"))
        need(all(isinstance(x,str) and x.strip() for x in fields),"incomplete medicine identity")
        return ("medicine",)+fields
    return ("individual",p["key"])
def verified_existing(root, items):
    spec=importlib.util.spec_from_file_location("prior_import",root/"scripts/photo-review/import-v8-private-review.py")
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    keys=mod.existing(root)
    hashes=set()
    for file,field in (("photo-approvals.json","approved"),("family-photo-library.json","entries"),
                       ("photo-candidates.json","candidates"),("family-photo-candidates.json","candidates"),
                       ("family-reference-photos.json","entries")):
        hashes.update(r["sha256"] for r in load(root/"src/data/catalog-review"/file)[field])
    for mf in (root/"docs/review/packshots").glob("*/manifest.json"):
        for r in load(mf)["entries"]:
            hashes.add(r["sha256"])
    return keys,hashes
def verify(package,root):
    need(package.stat().st_size==22119328 and sha(package.read_bytes())==PIN,"unrecognized archive")
    items=load(root/"src/data/clinical-rules/unified-product-review.json")["items"]
    catalog={p["key"]:p for p in items}
    need(len(catalog)==len(items)==550,"catalog baseline changed; reconcile first")
    prior,hashes=verified_existing(root,items)
    groups={group(catalog[k]) for k in prior if k in catalog}
    rows=[];payload={};seen=set();decisions=[]
    Image.MAX_IMAGE_PIXELS=20_000_000
    with ZipFile(package) as z:
        names=z.namelist()
        need(len(names)==len(set(names)) and z.testzip() is None,"archive integrity")
        m=json.loads(z.read("manifest.json")); a=json.loads(z.read("final-audit.json"))
        records={r["key"]:r for r in m["records"]}
        need(len(records)==550 and set(records)==set(catalog),"catalog identity mismatch")
        need(a["stage"]=="V58" and a["visualMatchApproved"]==18 and len(a["approved"])==18 and a["productionApprovalsGranted"]==0 and a["clinicalApprovalsGranted"]==0,"review scope mismatch")
        for r in a["approved"]:
            k=r["key"]; p=catalog[k]; rec=records[k]; primary=rec["primary"]
            need(re.fullmatch(r"(?:base|family):[a-z0-9][a-z0-9_-]*",k) is not None,"invalid key")
            g=group(p)
            need(tuple(r["group"])==g and group(rec)==g and g not in seen,"group identity mismatch")
            seen.add(g)
            need(norm(p["name"])==norm(rec["name"]) and p.get("reportedIdentity")==rec.get("reportedIdentity"),"record identity changed")
            need(r["visualMatchApproved"] is True and rec["visualMatchApproved"] is True and all(r.get(f,False) is False for f in FLAGS) and all(rec.get(f,False) is False for f in FLAGS),"approval boundary")
            need(primary["sha256"]==r["sha256"] and primary["path"]==r["path"] and rec["status"]=="direct_candidate","primary mismatch")
            path=r["path"]; digest=r["sha256"]
            need(re.fullmatch(r"assets/[a-f0-9]{64}\.(?:webp|jpg|jpeg|png)",path) and Path(path).stem==digest,"unsafe image path")
            raw=z.read(path);need(sha(raw)==digest and len(raw)<=1024*1024,"asset integrity")
            with Image.open(io.BytesIO(raw)) as im:
                need(im.format in ("JPEG","PNG","WEBP") and getattr(im,"n_frames",1)==1 and im.size==(primary["width"],primary["height"]),"image geometry")
                im.load()
            if k in prior or g in groups:
                decisions.append(dict(key=k,status="existing_reference_retained"));continue
            if digest in hashes:
                decisions.append(dict(key=k,status="hold_cross_group_digest_collision"));continue
            name=k.replace(":","--")+Path(path).suffix
            need(name not in payload,"filename collision")
            payload[name]=raw;groups.add(g);hashes.add(digest)
            entry=dict(productKey=k,file=name,sha256=digest,width=primary["width"],height=primary["height"],
                       sourceImageUrl=primary.get("sourceImageUrl"),sourcePage=primary.get("source"),visualMatchApproved=True,
                       reusePermission="not_independently_verified",visualDisposition="packshot_candidate",
                       **{f:False for f in FLAGS})
            if g[0]=="medicine":
                aliases=sorted(q["key"] for q in items if q["key"]!=k and q["key"] not in prior and group(q)==g)
                if aliases:entry.update(representativeFor=aliases,representativeName=p["name"])
            rows.append(entry)
            decisions.append(dict(key=k,status="stage_private"))
    need(len(seen)==18 and len(rows)==len(payload),"incomplete review")
    return dict(schemaVersion=1,mode="private_bulk_packshot_review_only",packageSha256=PIN,entries=rows),payload,decisions
def stage(package,root,write=False):
    manifest,payload,decisions=verify(package,root)
    print(json.dumps(decisions,ensure_ascii=False,indent=2))
    if not write or not payload:return
    dest=root/FOLDER
    need(not dest.exists() and not dest.is_symlink(),"refusing to overwrite overlay")
    need(subprocess.run(["git","check-ignore","-q",str(FOLDER/"manifest.json")],cwd=root).returncode==0,"overlay not ignored")
    need(not subprocess.check_output(["git","ls-files","--",str(FOLDER)],cwd=root).strip(),"overlay tracked")
    parent=dest.parent
    need(parent.is_dir() and not parent.is_symlink() and parent.resolve().is_relative_to(root.resolve()),"unsafe destination")
    tmp=Path(tempfile.mkdtemp(prefix=".bulkprivate-",dir=parent))
    try:
        for name,raw in payload.items():(tmp/name).write_bytes(raw)
        (tmp/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        need(not dest.exists(),"overlay appeared")
        tmp.rename(dest)
    finally:
        if tmp.exists():shutil.rmtree(tmp)
    print("Private shared review only; no runtime approval or public image upload.")
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("package",type=Path);p.add_argument("--stage-local",action="store_true");a=p.parse_args()
    stage(a.package,ROOT,a.stage_local)
