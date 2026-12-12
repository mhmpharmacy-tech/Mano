"""Re-fetch exact public-source images for private review. Never activate runtime assets."""
import hashlib, io, json, re, sys
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
HOSTS={"kharazmipharm.com","daroosanj.com","www.nestle.ir"}
MAX=8*1024*1024
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def require(test,msg):
    if not test: raise ValueError(msg)
def recover(r,out):
    result=dict(productKey=r["productKey"],sourceImage=r["sourceImage"],expectedSha256=r["sha256"],status="not_acquired",photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
    try:
        u=urlsplit(r["sourceImage"])
        require(u.scheme=="https" and u.hostname in HOSTS and u.port in (None,443) and not u.username and not u.password,"invalid origin")
        require(re.fullmatch(r"[0-9a-f]{64}",r["sha256"]) and r["file"] in [r["sha256"]+e for e in (".jpg",".png",".webp")],"invalid pin")
        with build_opener(NoRedirect()).open(Request(r["sourceImage"],headers={"User-Agent":"Mozilla/5.0 MANO public-source image review","Accept":"image/jpeg,image/png,image/webp"}),timeout=18) as f:
            require(f.geturl()==r["sourceImage"],"changed source")
            require(f.headers.get_content_type() in {"image/jpeg","image/png","image/webp","application/octet-stream"},"not an image response")
            raw=f.read(MAX+1)
        require(32<len(raw)<=MAX,"size out of bounds")
        digest=hashlib.sha256(raw).hexdigest()
        result["observedSha256"]=digest
        require(digest==r["sha256"],"bytes differ from approved review pin")
        with Image.open(io.BytesIO(raw)) as im:
            require(im.size==(r["width"],r["height"]) and im.format in {"JPEG","PNG","WEBP"} and getattr(im,"n_frames",1)==1,"decoded image differs")
            im.verify()
        (out/"originals"/r["file"]).write_bytes(raw)
        result.update(status="exact_bytes_recovered",file="originals/"+r["file"],width=r["width"],height=r["height"],sha256=digest)
    except (OSError,ValueError,Image.DecompressionBombError) as e:
        result.update(errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:200])
    return result
def main(out):
    from concurrent.futures import ThreadPoolExecutor
    require(out!=ROOT and ROOT not in out.parents,"external output required")
    rows=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261212-eight-public-packshot-pins.json").read_text())["rows"]
    require(len(rows)==len({r["productKey"] for r in rows})==len({r["sha256"] for r in rows})==8,"wrong scope")
    out.mkdir(parents=True,exist_ok=False);(out/"originals").mkdir()
    Image.MAX_IMAGE_PIXELS=20_000_000
    with ThreadPoolExecutor(max_workers=3) as pool:
        results=list(pool.map(lambda r:recover(r,out),rows))
    report=dict(mode="public_source_review_only",attempted=8,exactRecovered=sum(r["status"]=="exact_bytes_recovered" for r in results),approvals=0,rows=results)
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__": main(Path(sys.argv[1]).resolve())
