"""Acquire product-page candidate images from the preserved first discovery report.
All files remain unverified acquisition evidence; nothing is imported to runtime.
"""
import argparse, hashlib, io, json, re, time
from collections import defaultdict, Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, quote, unquote
from urllib.request import HTTPRedirectHandler, Request, build_opener
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
REPORT=ROOT/"docs/review/catalog-photo-discovery/20261206-batch0.json"
HOSTS={"asamdaroo.com","bsk.ir","daroomaroo.com","daroozhi.com","darumika.com","darunet.com","darunex.com","digionlinepharmacy.com","ebneyamin.ir","farabiotic.com","genesabz.com","hakimanteb.com","hivaj.com","mer30daru.com","payadaroo.com","rx1.ir","sabads.com","api.sabads.com","shafacenter.com","www.davacenter.com"}
MAX_BYTES=8*1024*1024
FORMATS={"JPEG":"jpg","PNG":"png","WEBP":"webp"}
SKIP=re.compile(r"(?:molecule|placeholder|no[-_]?image|default[-_]?image|favicon|(?:^|[/_-])(?:apple-touch-icon|icon|site-icon)(?:[-_.0-9/]|$)|logo|banner|sprite|avatar|بروشور|جدول)",re.I)
def require(ok,msg):
    if not ok:raise ValueError(msg)
# Visually inspected 2026-12-07: the first retail image is Fluticomex
# (fluticasone), mislabeled as Mometomex (mometasone); the second is a person.
# Do not reuse these misleading source URLs for any catalog acquisition.
REJECTED_SOURCE_PATHS = {
    ("darunet.com", "/wp-content/uploads/2024/04/اسپری-بینی-رستانکس-20-میلی-لیتر-سینادارو-750x421.jpg"),
    ("darunet.com", "/wp-content/uploads/2024/04/اسپری-مومتومکس-20-میلی-لیتر-دنیای-بهشت.jpg"),
    ("darunet.com", "/wp-content/uploads/2024/04/اسپری-مومتومکس-20-میلی-لیتر-750x750.jpg"),
}
def normalized(url,allowed):
    p=urlsplit(url)
    require(p.scheme=="https" and p.hostname in allowed and not p.username and not p.password and p.port in (None,443),"outside source HTTPS allowlist")
    require((p.hostname, unquote(p.path)) not in REJECTED_SOURCE_PATHS,"visually rejected misleading source")
    require(not SKIP.search(p.path),"non-product or promotional path")
    return urlunsplit((p.scheme,p.netloc,quote(p.path,safe="/%:@!$&'()*+,;=-._~"),quote(p.query,safe="%=&/:?+,-._~"),""))
class RestrictedRedirect(HTTPRedirectHandler):
    def __init__(self,hosts):self.hosts=hosts
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        return super().redirect_request(req,fp,code,msg,headers,normalized(newurl,self.hosts))
def acquire(url,host):
    allowed={host}
    if host in {"sabads.com","api.sabads.com"}:allowed.update({"sabads.com","api.sabads.com"})
    require(allowed<=HOSTS,"unknown page host")
    opener=build_opener(RestrictedRedirect(allowed))
    with opener.open(Request(normalized(url,allowed),headers={"User-Agent":"MANO catalog image reference review/1.0","Accept":"image/jpeg,image/png,image/webp"}),timeout=15) as response:
        final=normalized(response.geturl(),allowed)
        require(response.headers.get_content_type() in ("image/jpeg","image/png","image/webp","application/octet-stream"),"unexpected content type")
        raw=response.read(MAX_BYTES+1)
    require(32<len(raw)<=MAX_BYTES,"image size limit")
    with Image.open(io.BytesIO(raw)) as im:
        fmt=im.format
        w,h=im.size
        require(fmt in FORMATS and getattr(im,"n_frames",1)==1 and min(w,h)>=120 and w*h<=20_000_000,"invalid dimensions or format")
        im.verify()
    return raw,fmt,w,h,final
def run(output):
    report=json.loads(REPORT.read_text(encoding="utf-8"))
    require(report["mode"]=="unverified_source_metadata_only" and report["attemptedGroups"]==80 and report["groupsWithCandidateLinks"]==49 and report["imageFilesAcquired"]==0 and report["provenance"]["artifactId"]==15982690476,"unexpected source report")
    rows=[r for r in report["rows"] if r["candidates"]]
    require(len(rows)==49 and len({r["productKey"] for r in rows})==49,"source denominator mismatch")
    output.mkdir(parents=True,exist_ok=False)
    (output/"originals").mkdir()
    Image.MAX_IMAGE_PIXELS=20_000_000
    hosts=defaultdict(list)
    for r in rows:hosts[urlsplit(r["page"]).hostname].append(r)
    def worker(batch):
        result=[]
        for r in batch:
            key=r["productKey"]
            require(re.fullmatch(r"(?:family|base):[a-z0-9][a-z0-9_-]*",key),"invalid canonical key")
            host=urlsplit(r["page"]).hostname
            entry=dict(productKey=key,group=r["group"],page=r["page"],status="not_acquired",attempts=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
            for c in r["candidates"][:3]:
                url=c["url"]
                try:
                    require(all(c.get(k) is False for k in ("photoApproved","labelVerified","clinicalApproved","bytesAcquired")),"unexpected source approval")
                    raw,fmt,w,h,final=acquire(url,host)
                    name=key.replace(":","--")+"."+FORMATS[fmt]
                    file="originals/"+name
                    (output/file).write_bytes(raw)
                    entry.update(status="candidate_unreviewed",sourceImageUrl=url,finalUrl=final,file=file,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),width=w,height=h,format=fmt)
                    break
                except (OSError,ValueError,Image.DecompressionBombError) as e:
                    entry["attempts"].append(dict(url=url,errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:200]))
                finally:time.sleep(1.0)
            result.append(entry)
        return result
    with ThreadPoolExecutor(max_workers=4) as pool:
        results=[r for batch in pool.map(worker,hosts.values()) for r in batch]
    hashes=defaultdict(list)
    for r in results:
        if "sha256" in r:hashes[r["sha256"]].append(r["productKey"])
    for r in results:
        if "sha256" in r and len(hashes[r["sha256"]])>1:
            r.update(status="duplicate_needs_identity_review",sameImageAs=[k for k in hashes[r["sha256"]] if k!=r["productKey"]])
    counts=Counter(r["status"] for r in results)
    out=dict(schemaVersion=1,mode="unverified_originals_only",sourceReportArtifactId=15982690476,attemptedUnits=len(results),originalFilesAcquired=sum("sha256" in r for r in results),uniqueUnreviewedCandidates=counts["candidate_unreviewed"],duplicateNeedsReview=counts["duplicate_needs_identity_review"],failed=counts["not_acquired"],approvedPhotos=0,rows=results)
    (output/"acquisition-report.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in out.items() if k!="rows"},indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("output",type=Path);a=p.parse_args()
    require(a.output.resolve()!=ROOT and ROOT not in a.output.resolve().parents,"output must stay outside repository")
    run(a.output)
