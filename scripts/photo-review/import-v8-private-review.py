"""Import pinned V8 through V16 archives into the ignored review overlay, never runtime."""
import argparse, hashlib, io, json, re, shutil, subprocess, tempfile
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
PIN="1dc542c2a60028288951173db40b3c70768f8b059aa0f95aed0c21394d9778fe"
SIZE=11630700
PACKAGES={PIN:(SIZE,254),"59cfb988b6c76b366ef0f522bc1711aa31e156fe93374847bbc960e4368547f6":(11932270,258),"fea34df17bd76f7c0e2f0fec504b8f2b1d1a9fb652d9a66223430039a9524997":(12788703,260),"91cd5c44c3c0d7bb02011fd8198421412dd204faf65975956ca7cc4be019a4f9":(12984543,261),"97bcf17d522f6054190ef201299b3e89053c67dc1dfbf1e316c85a491f56a708":(13055296,262),"dbb6dc6e44a93ae63ba20280abe36614605961364c813411827e025451c5252d":(13312658,264),"fd370dcad1ff4f2b11c057dc44210bfbec67fe5204ede2673dbe378920155ce7":(13725093,264),"eeda2cbc8a21af7773e9d0aa0de9dfaa19e37047a2cbc9fd4e0fa715f6b15c51":(14088951,269),"6b4b0986c227d5a2c0c5e61e39f385acc3ad40eadc1276111755842313882269":(14333009,271)}
HOLD_COUNTS={"fd370dcad1ff4f2b11c057dc44210bfbec67fe5204ede2673dbe378920155ce7":25,"eeda2cbc8a21af7773e9d0aa0de9dfaa19e37047a2cbc9fd4e0fa715f6b15c51":25,"6b4b0986c227d5a2c0c5e61e39f385acc3ad40eadc1276111755842313882269":25}
FOLDER=Path("docs/review/packshots/20261206-bulkprivate")
FLAGS=("photoApproved","labelVerified","clinicalApproved","runtimeImported")
HYGIENE={"hyg_babyland_bottle_cleanser_500","hyg_babyland_toy_cleanser_500","hyg_firooz_plain_oil_200","hyg_irox_atopix","hyg_irox_vaseline_zinc","hyg_sivand_cz_cream","hyg_sivand_syndet"}
def need(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def load(p): return json.loads(p.read_text(encoding="utf-8"))
def existing(root):
    data=root/"src/data/catalog-review"
    keys=set()
    for file,field,origin,folder in (
        ("photo-approvals.json","approved","base","photos"),
        ("family-photo-library.json","entries","family","family-photos"),
        ("photo-candidates.json","candidates","base","candidate-photos"),
        ("family-photo-candidates.json","candidates","family","family-candidate-photos"),
        ("family-reference-photos.json","entries","family","family-reference-photos")):
        for r in load(data/file)[field]:
            p=data/folder/r["category"]/(r["id"]+".webp")
            need(p.is_file() and sha(p.read_bytes())==r["sha256"],"registered image integrity")
            keys.add(origin+":"+r["id"])
    for mf in (root/"docs/review/packshots").glob("*/manifest.json"):
        for r in load(mf)["entries"]:
            need(Path(r["file"]).name==r["file"],"prior path mismatch")
            p=mf.parent/r["file"]
            need(p.is_file() and sha(p.read_bytes())==r["sha256"],"prior image integrity")
            keys.add(r["productKey"])
    return keys
def eligible(r,catalog,prior):
    k=r["productKey"]
    if r["triageStatus"]=="hold": return "held"
    if k in HYGIENE: return "unmapped_hygiene"
    need(k in catalog,"unknown product")
    return "already_registered" if k in prior else "stage"
def medicine_identity(p):
    if p.get("origin")!="family" or p.get("group")!="medicine": return None
    i=p.get("reportedIdentity") or {}
    fields=tuple(i.get(k) for k in ("active","form","strength"))
    return fields if all(isinstance(v,str) and v.strip() for v in fields) else None
CALCICARE_SOURCE="family:kharazmi-calcicare-200"
CALCICARE_TARGET="base:kharazmi-calcicare"
CALCICARE_ORIGINAL="b8fdae66e1fcedb3229083b583f58bc2859539dd9b2f398d1786e3bfcc3a036d"
def add_calcicare_reference(rows,items,prior,held,package_sha):
    # Narrow image-evidence mapping only; no clinical or catalog identity merge.
    if package_sha!="6b4b0986c227d5a2c0c5e61e39f385acc3ad40eadc1276111755842313882269":return 0
    by_key={p["key"]:p for p in items}
    a,b=by_key.get(CALCICARE_SOURCE),by_key.get(CALCICARE_TARGET)
    if not a or not b:return 0
    direct={r["productKey"] for r in rows}|prior|held
    if CALCICARE_TARGET in direct:return 0
    if any(CALCICARE_TARGET in r.get("representativeFor",[]) for r in rows):return 0
    if a.get("group")!="supplement" or b.get("group")!="supplement" or a.get("sourceStatus")=="conflict" or b.get("sourceStatus")=="conflict":return 0
    if b.get("pack")!="200 mL" or (a.get("reportedIdentity") or {}).get("pack")!="200 میلی‌لیتر":return 0
    if CALCICARE_TARGET not in a.get("duplicateCandidates",[]) or CALCICARE_SOURCE not in b.get("duplicateCandidates",[]):return 0
    for r in rows:
        if r["productKey"]==CALCICARE_SOURCE and r.get("originalSha256")==CALCICARE_ORIGINAL:
            r["representativeFor"]=[CALCICARE_TARGET]
            r["representativeName"]=a["name"]
            return 1
    return 0
def add_representatives(rows,items,prior):
    by_key={p["key"]:p for p in items}
    direct={r["productKey"] for r in rows}|prior
    assigned=set()
    for r in sorted(rows,key=lambda x:x["productKey"]):
        p=by_key[r["productKey"]]
        ident=medicine_identity(p)
        if ident is None:continue
        aliases=sorted(q["key"] for q in items if q["key"] not in direct and q["key"] not in assigned and medicine_identity(q)==ident)
        if aliases:
            r["representativeFor"]=aliases
            r["representativeName"]=p["name"]
            assigned.update(aliases)
    return len(assigned)
def verify(package,root):
    package_sha=sha(package.read_bytes())
    spec=PACKAGES.get(package_sha)
    need(spec is not None and package.stat().st_size==spec[0],"review archive checksum mismatch")
    expected_count=spec[1]
    items=load(root/"src/data/clinical-rules/unified-product-review.json")["items"]
    catalog={r["key"] for r in items}
    need(len(catalog)==len(items),"duplicate catalog identity")
    prior=existing(root)
    payload={}; rows=[]; keys=set(); hashes=set(); counts={}; held=set()
    Image.MAX_IMAGE_PIXELS=20_000_000
    with ZipFile(package) as z:
        names=z.namelist()
        need(len(names)==len(set(names)) and z.testzip() is None,"ZIP integrity")
        m=json.loads(z.read("manifest.json"))
        need(m["schemaVersion"]==1 and m["mode"]=="triaged_static_review_only" and len(m["entries"])==expected_count,"manifest scope")
        for r in m["entries"]:
            k=r["productKey"]; name=r["file"]; status=r["triageStatus"]
            need((k in catalog or k in HYGIENE) and k not in keys,"unknown or repeated identity")
            need(all(r.get(f) is False for f in FLAGS) and r.get("productionDisplayAllowed",False) is False and r["reusePermission"]=="not_verified","approval boundary")
            need(status in ("hold","candidate_review_only"),"invalid triage")
            prefix="held-images/" if status=="hold" else "candidate-images/"
            need(name==k.replace(":","--")+".webp" and r["relativePath"]==prefix+name,"archive path mismatch")
            raw=z.read(prefix+name); h=sha(raw)
            need(h==r["sha256"] and h not in hashes and len(raw)==r["bytes"] and len(raw)<=1024*1024,"image integrity")
            with Image.open(io.BytesIO(raw)) as im:
                need(im.format=="WEBP" and im.n_frames==1 and im.size==(r["width"],r["height"]),"image geometry")
                im.load()
            keys.add(k);hashes.add(h)
            outcome=eligible(r,catalog,prior);counts[outcome]=counts.get(outcome,0)+1
            if outcome=="held":held.add(k)
            if outcome!="stage":continue
            payload[name]=raw
            rows.append(dict(r,productionDisplayAllowed=False,visualDisposition="packshot_candidate",relativePath=name))
    need(len(keys)==len(hashes)==expected_count and counts.get("held")==HOLD_COUNTS.get(package_sha,26) and counts.get("unmapped_hygiene")==7,"archive scope mismatch")
    counts["representativeAliases"]=add_representatives(rows,items,prior|held)
    counts["representativeAliases"]+=add_calcicare_reference(rows,items,prior,held,package_sha)
    return {"schemaVersion":1,"mode":"private_bulk_packshot_review_only","packageSha256":package_sha,"entries":rows},payload,counts
def stage(package,root,write=False):
    manifest,payload,counts=verify(package,root)
    print(json.dumps(counts,sort_keys=True))
    if not write:return
    dest=root/FOLDER
    need(not dest.exists() and not dest.is_symlink(),"refusing existing overlay")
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
    print("Private review only. No runtime or Git import.")
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("package",type=Path);p.add_argument("--stage-local",action="store_true");a=p.parse_args()
    stage(a.package,ROOT,a.stage_local)
