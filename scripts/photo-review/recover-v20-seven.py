"""Recover seven exact source candidates; never approve or import images."""
import hashlib, importlib.util, io, json, sys
from pathlib import Path
from urllib.parse import urlsplit, quote
from urllib.request import Request, build_opener, HTTPRedirectHandler
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
def load(name,file):
    s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
g=load("gallery","acquire-v16-irc-gallery.py")
b=load("blocked","recover-active-gap-binaries.py")
DENIED=set(b.REJECTED)|{x["sha256"] for x in json.loads((ROOT/"src/data/catalog-review/photo-exclusions.json").read_text())["blocked"]}
FLAGS=dict.fromkeys(("photoApproved","labelVerified","clinicalApproved","runtimeImported","productionDisplayAllowed"),False)
ROWS=[
("family:betamethasone-behsa-cream-15","med-f760","https://cms.behsapharma.ir/api/media/file/23-1080x1080.webp"),
("family:betamethasone-behsa-oint-15","med-yy4s","https://cms.behsapharma.ir/api/media/file/24-1080x1080.webp"),
("family:clotrimazole-parsdaru-cream-15","med-p6jp","https://parsdarou.ir/wp-content/uploads/2024/10/کلوتریمازول-1-درصد-scaled.jpg"),
("family:cloviraz-razan-120","med-qot1","https://razanpharmed.com/wp-content/uploads/2025/09/10-1.webp"),
("family:exidel-aburaihan-cream-30","med-krg5","https://www.aburaihan.com/wp-content/uploads/2026/01/اگزیدل.webp"),
("family:guaiaphax-kharazmi-60","med-l4pp",None),
("family:zoviramin-amin-120","med-g8ss",None)]
HOSTS={"cms.behsapharma.ir","parsdarou.ir","razanpharmed.com","www.aburaihan.com","irc.fda.gov.ir"}
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
Image.MAX_IMAGE_PIXELS=20_000_000
def fetch(url):
    u=urlsplit(url)
    if u.scheme!="https" or u.hostname not in HOSTS or u.username or u.password or u.port not in (None,443):raise ValueError("source host")
    safe=u._replace(path=quote(u.path,safe="/%"),query=quote(u.query,safe="=&%")).geturl()
    with build_opener(NoRedirect()).open(Request(safe,headers={"User-Agent":"MANO review-only reference recovery","Accept":"image/*"}),timeout=15) as resp:
        if resp.headers.get_content_type() not in ("image/png","image/jpeg","image/webp","application/octet-stream"):raise ValueError("not an image")
        raw=resp.read(8*1024*1024+1)
    if len(raw)>8*1024*1024:raise ValueError("size")
    digest=hashlib.sha256(raw).hexdigest()
    if digest in DENIED:raise ValueError("prior rejected hash")
    with Image.open(io.BytesIO(raw),formats=["PNG","JPEG","WEBP"]) as im:
        if min(im.size)<250 or max(im.size)>4096 or getattr(im,"n_frames",1)!=1:raise ValueError("geometry")
        im.load();w,h=im.size;ext={"PNG":"png","JPEG":"jpg","WEBP":"webp"}[im.format];pix=hashlib.sha256(f"{w}x{h}:".encode()+im.convert("RGBA").tobytes()).hexdigest()
    return raw,digest,pix,w,h,ext
def worker(row):
    key,slug,direct=row;page="https://pillix.ir/medicine/"+slug
    r=dict(productKey=key,registryPage=page,status="not_acquired",attempts=[],**FLAGS)
    urls=[direct] if direct else []
    def attempt(url):
        try:
            raw,digest,pix,w,h,ext=fetch(url)
            r.update(status="candidate_unreviewed",sourceImage=url,sha256=digest,pixelSha256=pix,width=w,height=h,file="originals/"+digest+"."+ext)
            return raw
        except (OSError,ValueError,Image.DecompressionBombError) as e:r["attempts"].append({"url":url,"error":type(e).__name__,"detail":str(e)[:120]});return None
    for url in urls:
        raw=attempt(url)
        if raw is not None:return r,raw
    try:
        urls=g.package_links(g.discovery.fetch(page))
        for url in urls[:3]:
            if not g.ATTACH.fullmatch(url):continue
            raw=attempt(url)
            if raw is not None:return r,raw
    except (OSError,ValueError,LookupError) as e:r["attempts"].append({"url":page,"error":type(e).__name__,"detail":str(e)[:120]})
    return r,None
def main(out):
    assert out!=ROOT and ROOT not in out.parents
    catalog={r["key"] for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text())["items"]}
    excluded=set(json.loads((ROOT/"src/data/clinical-rules/owner-catalog-scope-v71.json").read_text())["excludedKeys"])
    assert len(ROWS)==7 and all(r[0] in catalog and r[0] not in excluded for r in ROWS)
    out.mkdir(parents=True,exist_ok=False);(out/"originals").mkdir()
    seen={};rows=[]
    with ThreadPoolExecutor(max_workers=4) as pool:
        for r,raw in pool.map(worker,ROWS):
            if raw is not None:
                if r["pixelSha256"] in seen:
                    r["status"]="duplicate_identity_hold";r["samePixelsAs"]=seen[r["pixelSha256"]];r.pop("file")
                else:
                    (out/r["file"]).write_bytes(raw);seen[r["pixelSha256"]]=r["productKey"]
            rows.append(r)
    report=dict(mode="private_candidate_recovery",attemptedGroups=7,uniqueFiles=len(seen),rows=rows,**FLAGS)
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print("Seven groups attempted; unique candidate files:",len(seen))
if __name__=="__main__":main(Path(sys.argv[1]).resolve())
