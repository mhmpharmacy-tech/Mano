"""Acquire eight checksum-provenanced retry-discovery candidates for private review."""
import hashlib,importlib.util,json,re,sys,time
from pathlib import Path
from urllib.parse import urlsplit,urlunsplit
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("batch0",Path(__file__).with_name("acquire-discovered-catalog-batch0.py"))
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
def need(ok,msg):
    if not ok:raise ValueError(msg)
def main(out):
    doc=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261206-retry-eight-sources.json").read_text())
    need(doc["mode"]=="unverified_retry_discovery_sources" and doc["provenance"]["archiveSha256"]=="b2fbeef3760a47bbbed96d677ca9df9fd276162d36957c2c16780c059bb4fe99","invalid discovery provenance")
    rows=doc["rows"]
    keys={p["key"] for p in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text())["items"]}
    need(len(rows)==len({r["productKey"] for r in rows})==8,"unexpected retry scope")
    out.mkdir(parents=True,exist_ok=False);(out/"originals").mkdir()
    Image.MAX_IMAGE_PIXELS=20_000_000
    results=[]
    for c in rows:
        k=c["productKey"];url=c["url"];host=urlsplit(c["page"]).hostname
        need(k in keys and re.fullmatch(r"base:[a-z0-9-]+",k) and all(c.get(f) is False for f in ("photoApproved","labelVerified","clinicalApproved","bytesAcquired")),"invalid candidate")
        need(host in {"bsk.ir","darumika.com","darunet.com","payadaroo.com","sabads.com","www.davacenter.com"} and urlsplit(url).hostname==host,"unexpected source host")
        r=dict(productKey=k,group=["individual",k],page=c["page"],sourceImageUrl=url,status="not_acquired",photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
        if host=="sabads.com":
            p=urlsplit(url)
            need(re.fullmatch(r"/api/v1/media/[A-Z0-9]{26}/variants/product_main(?:/[a-f0-9]{32})?",p.path),"unexpected media path")
            url=urlunsplit(("https","api.sabads.com",p.path,p.query,""))
        try:
            raw,fmt,w,h,final=d.acquire(url,host)
            name="originals/"+k.replace(":","--")+"."+d.FORMATS[fmt]
            (out/name).write_bytes(raw)
            r.update(status="candidate_unreviewed",file=name,sha256=hashlib.sha256(raw).hexdigest(),finalUrl=final,width=w,height=h,format=fmt,bytes=len(raw))
        except (OSError,ValueError,Image.DecompressionBombError) as e:
            r.update(errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:200])
        finally:time.sleep(1)
        results.append(r)
    count=sum(r["status"]=="candidate_unreviewed" for r in results)
    report=dict(schemaVersion=1,mode="unverified_originals_only",attemptedUnits=8,originalFilesAcquired=count,failed=8-count,approvedPhotos=0,rows=results)
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"},indent=2))
if __name__=="__main__":
    out=Path(sys.argv[1]).resolve();need(ROOT not in out.parents and out!=ROOT,"output must stay outside repository");main(out)
