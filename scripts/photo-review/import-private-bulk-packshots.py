"""Stage the pinned 103 review-only display images into a git-ignored local overlay.
Never stage these files for Git, public distribution, or clinical approval.
"""
import argparse,hashlib,io,json,re,shutil,subprocess,tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
PACKAGE_SHA="891251120f2f259c7208e4eb16f00bc8f68a82a0414b33fcf71fb227fe972e0d"
FOLDER=Path("docs/review/packshots/20261206-bulkprivate")
FLAGS=("photoApproved","labelVerified","clinicalApproved","runtimeImported")
def need(ok,msg):
    if not ok:raise ValueError(msg)
def digest(raw):return hashlib.sha256(raw).hexdigest()
def load(p):return json.loads(p.read_text(encoding="utf-8"))
def verify_package(package,root):
    need(package.stat().st_size==16914423 and digest(package.read_bytes())==PACKAGE_SHA,"unexpected package checksum")
    catalog={p["key"]:p for p in load(root/"src/data/clinical-rules/unified-product-review.json")["items"]}
    triage=load(root/"docs/review/catalog-photo-discovery/20261206-combined-visual-triage.json")
    need(triage["combinedReviewPackage"]["sha256"]==PACKAGE_SHA,"triage checksum mismatch")
    prior=set()
    for path in (root/"docs/review/packshots").glob("*/manifest.json"):
        if path.parent!=root/FOLDER:
            prior.update(r["productKey"] for r in load(path)["entries"])
    approved={origin+":"+r["id"] for filename,field,origin in (("photo-approvals.json","approved","base"),("family-photo-library.json","entries","family"),("family-reference-photos.json","entries","family")) for r in load(root/"src/data/catalog-review"/filename)[field]}
    Image.MAX_IMAGE_PIXELS=20_000_000
    entries=[];payload={};keys=set();originals=set();display=set()
    with ZipFile(package) as z:
        need(len(z.namelist())==len(set(z.namelist()))==220 and z.testzip() is None,"invalid archive")
        m=json.loads(z.read("manifest.json"))
        need(m["mode"]=="review_only_unapproved" and m["counts"]=={"packshot_candidate":103,"hold":10,"exclude_display":2} and len(m["entries"])==115 and m["failed"]==15,"unexpected manifest")
        for r in m["entries"]:
            key=r["productKey"];status=r["visualDisposition"]
            need(key in catalog and key not in keys and re.fullmatch(r"(?:base|family):[a-z0-9][a-z0-9_-]*",key),"invalid canonical key")
            keys.add(key)
            need(all(r.get(f) is False for f in FLAGS) and r["reusePermission"]=="not_verified","unexpected approval")
            need(status in ("packshot_candidate","hold","exclude_display") and ((status=="hold")== (key in triage["hold"])) and ((status=="exclude_display")== (key in triage["excludeDisplay"])),"triage mismatch")
            original=z.read(r["originalFile"])
            need(digest(original)==r["originalSha256"] and r["originalSha256"] not in originals,"original digest mismatch")
            originals.add(r["originalSha256"])
            with Image.open(io.BytesIO(original)) as im:
                need(im.size==(r["width"],r["height"]),"original dimension mismatch")
                im.verify()
            if status!="packshot_candidate":continue
            need(key not in prior and key not in approved,"existing photo must not be overwritten")
            raw=z.read(r["displayFile"])
            h=digest(raw);name=key.replace(":","--")+".webp"
            need(h==r["displaySha256"] and h not in display and name not in payload and len(raw)<=1024*1024,"display digest mismatch")
            with Image.open(io.BytesIO(raw)) as im:
                need(im.format=="WEBP" and im.size==(r["displayWidth"],r["displayHeight"]),"display geometry mismatch")
                im.verify()
            display.add(h);payload[name]=raw
            entries.append(dict(productKey=key,file=name,sha256=h,width=r["displayWidth"],height=r["displayHeight"],originalSha256=r["originalSha256"],sourceImageUrl=r["sourceImageUrl"],sourcePage=r["sourcePage"],artifactId=r["archiveId"],archiveSha256=r["archiveSha256"],reusePermission="not_verified",visualDisposition="packshot_candidate",limitation="Private package-visible candidate; exact Iranian label and reuse permission not verified.",**{f:False for f in FLAGS}))
    need(len(entries)==len(payload)==103 and len(originals)==115,"incomplete package")
    return {"schemaVersion":1,"mode":"private_bulk_packshot_review_only","packageSha256":PACKAGE_SHA,"entries":entries},payload
def stage(package,root,write=False):
    manifest,payload=verify_package(package,root)
    dest=root/FOLDER
    if not write:
        print("Verified 115 originals and 103 review-only display files; no files written.");return
    need(not dest.exists() and not dest.is_symlink(),"refusing to overwrite local overlay")
    # Fail closed unless the exact destination is ignored, never tracked.
    need(subprocess.run(["git","check-ignore","-q",str(FOLDER/"manifest.json")],cwd=root).returncode==0,"overlay must be git ignored")
    need(not subprocess.check_output(["git","ls-files","--",str(FOLDER)],cwd=root).strip(),"overlay must not be tracked")
    parent=dest.parent
    need(parent.is_dir() and not parent.is_symlink() and parent.resolve().is_relative_to(root.resolve()),"unsafe overlay parent")
    temp=Path(tempfile.mkdtemp(prefix=".bulkprivate-",dir=parent))
    try:
        for name,raw in payload.items():(temp/name).write_bytes(raw)
        (temp/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        temp.rename(dest)
    finally:
        if temp.exists():shutil.rmtree(temp)
    print("Staged 103 local-only review images. No Git changes staged. Never publish this review build.")
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("package",type=Path);p.add_argument("--stage-local",action="store_true");a=p.parse_args()
    stage(a.package,ROOT,a.stage_local)
