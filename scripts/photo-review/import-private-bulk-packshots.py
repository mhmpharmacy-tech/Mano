"""Stage pinned review-only display images into a git-ignored local overlay.
Never stage these files for Git, public distribution, or clinical approval.
"""
import argparse,hashlib,io,json,re,shutil,subprocess,tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
PACKAGES={
"891251120f2f259c7208e4eb16f00bc8f68a82a0414b33fcf71fb227fe972e0d":dict(size=16914423,total=115,display=103,hold=10,excluded=2,failed=15,unique=115,triage="20261206-combined-visual-triage.json"),
"637e2f927e8af6b2bad54c406bd18191e8dc60accbe1431d8dc447d76116d7ff":dict(size=31297594,total=212,display=194,hold=16,excluded=2,failed=32,unique=211,triage="20261206-combined-visual-triage-v2.json"),
}
PACKAGES["277db3dec79d9a9a2f7e05d50ded6fecd0030dab37511feb7f0ab4d56bfd4f62"]=dict(size=32756026,total=232,display=214,hold=16,excluded=2,failed=12,unique=231,triage="20261206-combined-visual-triage-v3.json")
PACKAGES["e46024fbf1677a0dec0133100d4b2ee7e268966d26fc525a9d37b40e3fabab80"]=dict(size=33391064,total=240,display=215,hold=23,excluded=2,failed=12,unique=239,triage="20261206-combined-visual-triage-v4.json")
COMPACT_SHA="34fd625985c8d37bd7ea1bc09bd506aa48441263b1b7951371a0cb777b06a787"
COMPACT_SOURCE_SHA="e46024fbf1677a0dec0133100d4b2ee7e268966d26fc525a9d37b40e3fabab80"
PACKAGES["53dc865ad78d3014a632c5a4843f50bbda437d88d1be1818e9eaad2a59731535"]=dict(size=35510162,total=245,display=219,hold=24,excluded=2,failed=12,unique=244,triage="20261206-combined-visual-triage-v5.json")
PACKAGES["9fb3b8ac588f9731ccfcd0b50b815544faa76edfe2909b5c0efd4b17ab987503"]=dict(size=37520315,total=246,display=225,hold=19,excluded=2,failed=12,unique=246,triage="20261206-combined-visual-triage-v7.json")
PACKAGES["dc518a5623122459a6562265d09bb93672eb4994ade8f269411ed1313ef1573f"]=dict(size=37530122,total=246,display=226,hold=18,excluded=2,failed=12,unique=246,triage="20261206-combined-visual-triage-v8.json")
PACKAGES["8fc6b6212ccd9f14dc16169824ab9ddda0c6583091123a68cb458d6471d03672"]=dict(size=38380717,total=250,display=229,hold=19,excluded=2,failed=12,unique=250,triage="20261206-combined-visual-triage-v9.json")
COMPACT_PACKAGES={COMPACT_SOURCE_SHA:dict(sha=COMPACT_SHA,size=7218659,count=215,bytes=6906920),"53dc865ad78d3014a632c5a4843f50bbda437d88d1be1818e9eaad2a59731535":dict(sha="e5de4fe9e07412a88deb246ff94c11415205896ec857164471dff137c88e635f",size=7317273,count=219,bytes=6999988)}
COMPACT_PACKAGES["9fb3b8ac588f9731ccfcd0b50b815544faa76edfe2909b5c0efd4b17ab987503"]=dict(sha="d88888b20b66b04c048d7497e54cf7ac2f9742d66150a092bc5d377c7dcd2e3b",size=7581700,count=225,bytes=7256130)
COMPACT_PACKAGES["dc518a5623122459a6562265d09bb93672eb4994ade8f269411ed1313ef1573f"]=dict(sha="93a1e80978ac20461494d4da6395cfa0e0f55e877b1559c3f3e270d75f8249ad",size=7598200,count=226,bytes=7271294)
COMPACT_PACKAGES["8fc6b6212ccd9f14dc16169824ab9ddda0c6583091123a68cb458d6471d03672"]=dict(sha="a9c6d84a372bd244f1da21a6e4bf94f403d28ed957d2fbb2b743f98075abc86b",size=7746137,count=229,bytes=7415040)
FOLDER=Path("docs/review/packshots/20261206-bulkprivate")
FLAGS=("photoApproved","labelVerified","clinicalApproved","runtimeImported")
def need(ok,msg):
    if not ok:raise ValueError(msg)
def digest(raw):return hashlib.sha256(raw).hexdigest()
def load(p):return json.loads(p.read_text(encoding="utf-8"))
def verify_package(package,root):
    need(package.stat().st_size in {p["size"] for p in PACKAGES.values()},"unexpected package size")
    package_sha=digest(package.read_bytes())
    spec=PACKAGES.get(package_sha)
    need(spec is not None and package.stat().st_size==spec["size"],"unexpected package checksum")
    catalog={p["key"]:p for p in load(root/"src/data/clinical-rules/unified-product-review.json")["items"]}
    triage=load(root/"docs/review/catalog-photo-discovery"/spec["triage"])
    need(triage["combinedReviewPackage"]["sha256"]==package_sha,"triage checksum mismatch")
    prior=set()
    for path in (root/"docs/review/packshots").glob("*/manifest.json"):
        if path.parent!=root/FOLDER:
            prior.update(r["productKey"] for r in load(path)["entries"])
    approved={origin+":"+r["id"] for filename,field,origin in (("photo-approvals.json","approved","base"),("family-photo-library.json","entries","family"),("family-reference-photos.json","entries","family")) for r in load(root/"src/data/catalog-review"/filename)[field]}
    Image.MAX_IMAGE_PIXELS=20_000_000
    entries=[];payload={};keys=set();originals={};display=set()
    with ZipFile(package) as z:
        need(len(z.namelist())==len(set(z.namelist()))==spec["total"]+spec["display"]+2 and z.testzip() is None,"invalid archive")
        m=json.loads(z.read("manifest.json"))
        need(m["mode"]=="review_only_unapproved" and m["counts"]=={"packshot_candidate":spec["display"],"hold":spec["hold"],"exclude_display":spec["excluded"]} and len(m["entries"])==spec["total"] and m["failed"]==spec["failed"],"unexpected manifest")
        for r in m["entries"]:
            key=r["productKey"];status=r["visualDisposition"]
            need(key in catalog and key not in keys and re.fullmatch(r"(?:base|family):[a-z0-9][a-z0-9_-]*",key),"invalid canonical key")
            keys.add(key)
            need(all(r.get(f) is False for f in FLAGS) and r["reusePermission"]=="not_verified","unexpected approval")
            need(status in ("packshot_candidate","hold","exclude_display") and ((status=="hold")== (key in triage["hold"])) and ((status=="exclude_display")== (key in triage["excludeDisplay"])),"triage mismatch")
            original=z.read(r["originalFile"])
            need(digest(original)==r["originalSha256"],"original digest mismatch")
            originals.setdefault(r["originalSha256"],[]).append((key,status))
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
    need(len(entries)==len(payload)==spec["display"] and len(originals)==spec["unique"],"incomplete package")
    duplicates=[v for v in originals.values() if len(v)>1]
    need(not duplicates or (len(duplicates)==1 and {k for k,status in duplicates[0]}=={"base:irox-sweet-sleep-hair-body","base:irox-sweet-sleep-shampoo"} and all(status=="hold" for k,status in duplicates[0])),"unexpected duplicate identity")
    return {"schemaVersion":1,"mode":"private_bulk_packshot_review_only","packageSha256":package_sha,"entries":entries},payload
def verify_compact(package,manifest,payload):
    # The compact ZIP is a separately pinned derivative of the audited source package.
    # Require identical canonical identities, provenance, dimensions and alpha; no new approvals.
    source_sha=manifest["packageSha256"]
    spec=COMPACT_PACKAGES.get(source_sha)
    need(spec is not None,"compact source package mismatch")
    need(package.stat().st_size==spec["size"] and digest(package.read_bytes())==spec["sha"],"compact ZIP checksum mismatch")
    prefix=str(FOLDER)+"/"
    original={r["productKey"]:r for r in manifest["entries"]}
    result=[];files={};hashes=set()
    with ZipFile(package) as z:
        names=z.namelist()
        need(len(names)==len(set(names))==spec["count"]+1 and z.testzip() is None,"invalid compact archive")
        m=json.loads(z.read(prefix+"manifest.json"))
        need(m["schemaVersion"]==1 and m["mode"]=="private_bulk_packshot_review_only" and m["sourcePackageSha256"]==source_sha,"compact provenance mismatch")
        need(len(m["entries"])==len(original)==spec["count"],"compact count mismatch")
        for r in m["entries"]:
            key=r["productKey"]
            need(key in original,"unexpected compact key")
            old=original.pop(key)
            need(all(r.get(f) is False for f in FLAGS) and r["reusePermission"]=="not_verified" and r["visualDisposition"]=="packshot_candidate","compact approval boundary")
            need(all(r.get(k)==old.get(k) for k in ("file","width","height","sourceImageUrl","sourcePage","originalSha256","archiveSha256")) and r["archiveId"]==old["artifactId"],"compact product or provenance mismatch")
            need(r["previousDisplaySha256"]==old["sha256"] and r["previousBytes"]==len(payload[old["file"]]),"compact source derivative mismatch")
            raw=z.read(prefix+r["file"]);h=digest(raw)
            need(h==r["sha256"] and h not in hashes and len(raw)==r["bytes"] and len(raw)<=len(payload[old["file"]]),"compact bytes or duplicate mismatch")
            with Image.open(io.BytesIO(raw)) as im, Image.open(io.BytesIO(payload[old["file"]])) as previous:
                need(im.format=="WEBP" and im.n_frames==1 and im.size==previous.size==(r["width"],r["height"]),"compact image format or geometry mismatch")
                need(im.convert("RGBA").getchannel("A").tobytes()==previous.convert("RGBA").getchannel("A").tobytes(),"compact changed transparency")
            if r["encodingQuality"]=="existing":
                need(h==old["sha256"],"retained image changed")
            else:
                need(r["encodingQuality"] in (76,84) and r["psnrDb"]>=36 and r["edgeMeanAbsoluteError"]<=5,"compact quality gate failed")
            hashes.add(h);files[r["file"]]=raw
            result.append(dict(old,sha256=h,previousDisplaySha256=old["sha256"],bytes=len(raw),format="WEBP",frames=1,encodingQuality=r["encodingQuality"],psnrDb=r["psnrDb"],edgeMeanAbsoluteError=r["edgeMeanAbsoluteError"]))
        need(not original and set(names)=={prefix+"manifest.json"}|{prefix+k for k in files},"compact key or file inventory mismatch")
    need(sum(len(v) for v in files.values())==spec["bytes"],"compact total bytes mismatch")
    return dict(manifest,compactPackageSha256=spec["sha"],entries=result),files

def stage(package,root,write=False,compact=None):
    manifest,payload=verify_package(package,root)
    if compact is not None:manifest,payload=verify_compact(compact,manifest,payload)
    dest=root/FOLDER
    if not write:
        print(f"Verified package and {len(payload)} review-only display files; no files written.");return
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
    print(f"Staged {len(payload)} local-only review images. No Git changes staged. Never publish this review build.")
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("package",type=Path);p.add_argument("--stage-local",action="store_true");p.add_argument("--optimized",type=Path);a=p.parse_args()
    stage(a.package,ROOT,a.stage_local,a.optimized)
