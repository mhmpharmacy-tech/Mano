"""Download existing, registered source images once per uncovered photo unit.
Original bytes and review derivatives go only to a short-lived acquisition artifact.
This is acquisition, not visual identity confirmation, rights clearance, or approval.
"""
import argparse, importlib.util, json, hashlib, re
from collections import defaultdict, Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse
import time
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("family_acquisition",Path(__file__).with_name("acquire-family-packshots.py"))
acquisition=importlib.util.module_from_spec(spec)
spec.loader.exec_module(acquisition)
# Only explicitly reviewed existing base-catalog image hosts, not arbitrary discovery URLs.
acquisition.ALLOWED.update({"mer30daru.com","hivaj.com","www.biogaia.com","www.technolife.com","payadaroo.com"})
def read(path):return json.loads(path.read_text(encoding="utf-8"))
def require(ok,message):
    if not ok:raise ValueError(message)
def unit(p,origin):
    return acquisition.photo_group_key(p) if origin=="family" else ("base",p["id"])
def build_queue():
    data=ROOT/"src/data"
    registries=data/"catalog-review"
    seen=set()
    for path in (ROOT/"docs/review/packshots").glob("*/manifest.json"):
        for r in read(path)["entries"]:
            f=path.parent/r["file"]
            require(f.is_file() and hashlib.sha256(f.read_bytes()).hexdigest()==r["sha256"],"invalid archived source bytes")
            seen.add(r["productKey"])
    for filename,field,origin in (("photo-approvals.json","approved","base"),("family-photo-library.json","entries","family"),("photo-candidates.json","candidates","base"),("family-photo-candidates.json","candidates","family"),("family-reference-photos.json","entries","family")):
        seen.update(origin+":"+r["id"] for r in read(registries/filename)[field])
    screen={r["id"]:r["image"] for r in read(registries/"family-photo-visual-screen.json")["entries"] if r["status"]=="single_product_packshot_candidate"}
    groups=defaultdict(list)
    for origin,filename in (("family","family-care-intake.json"),("base","iran-product-evidence.json")):
        for p in read(data/"clinical-rules"/filename)["products"]:
            key=origin+":"+p["id"]
            group=unit(p,origin)
            ref=p.get("photoReference")
            if origin=="base" and isinstance(ref,str):
                ref=dict(image=ref,page=next((x for x in p["sources"] if isinstance(x,str) and x.startswith("https://") and "github.com" not in x),""),type="retailer")
            groups[group].append(dict(p,productKey=key,photoReference=ref,screened=origin=="family" and bool(ref) and screen.get(p["id"])==ref.get("image")))
    queue=[]
    for group,rows in groups.items():
        if any(p["productKey"] in seen for p in rows):continue
        eligible=[p for p in rows if isinstance(p.get("photoReference"),dict) and p["photoReference"].get("image") and p["photoReference"].get("page")]
        if not eligible:continue
        eligible.sort(key=lambda p:(not p["screened"],p["photoReference"].get("type")!="manufacturer",p["productKey"]))
        queue.append((group,eligible))
    return sorted(queue,key=lambda item:(not item[1][0]["screened"],item[1][0]["productKey"]))
def run(output):
    queue=build_queue()
    require(len(queue)<=100,"unexpected acquisition scope; recheck source queue")
    output.mkdir(parents=True,exist_ok=False)
    (output/"originals").mkdir()
    Image.MAX_IMAGE_PIXELS=20_000_000
    # Workers operate per host to limit repeated requests to the same seller.
    # A group uses its highest-ranked existing source in this pass.
    hosts=defaultdict(list)
    for group,rows in queue:
        p=rows[0]
        hosts[urlparse(p["photoReference"]["image"]).hostname or ""].append((group,p))
    def worker(entries):
        result=[]
        for group,p in entries:
            stable=p["productKey"].replace(":","--")
            require(re.fullmatch(r"[a-z0-9][a-z0-9_-]*",stable),"unsafe asset id")
            row=acquisition.download(dict(p,id=stable),output)
            row.update(productKey=p["productKey"],group=list(group),previousVisualScreen=p["screened"],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False)
            if row["status"]=="candidate_unreviewed":
                with Image.open(output/row["originalFile"]) as im:
                    row["originalWidth"],row["originalHeight"]=im.size
                    row["originalFormat"]=im.format
            result.append(row)
            time.sleep(1.0)
        return result
    with ThreadPoolExecutor(max_workers=4) as pool:
        report=[r for rows in pool.map(worker,hosts.values()) for r in rows]
    acquisition.mark_duplicate_images(report)
    states=Counter(r["status"] for r in report)
    result=dict(schemaVersion=1,mode="unverified_originals_and_derivatives_only",attemptedUnits=len(queue),previouslyScreenedUnits=sum(r["previousVisualScreen"] for r in report),originalFilesAcquired=sum("originalSha256" in r for r in report),uniqueUnreviewedCandidates=states["candidate_unreviewed"],duplicateNeedsReview=states["duplicate_needs_identity_review"],failed=states["not_acquired"],approvedPhotos=0,rows=report)
    (output/"acquisition-report.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="rows"},indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("output",type=Path)
    a=p.parse_args()
    require(ROOT not in a.output.resolve().parents and a.output.resolve()!=ROOT,"output must stay outside repository")
    run(a.output)
