"""Recover only known failed media URLs; no new product identity or approval."""
import hashlib,importlib.util,io,json,re,time
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit,urlunsplit
from urllib.request import Request,build_opener
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("batch0",Path(__file__).with_name("acquire-discovered-catalog-batch0.py"))
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
KEYS=set("""base:alhavi-vitokid
base:pediabest-ad-drops
base:seagull-kids-sunscreen-spray-spf50
family:adt-baby-vanilla
family:ardene-nappy
family:argibest-nutribest
family:babyline-hair-body-shampoo
family:cerelac-wheat-milk
family:hydroderm-kids-spf30
family:matilda-atopic-cleanser
family:matilda-cradle-cap-50
family:matilda-nappy-3in1
family:pediabest-multivitamin
family:proderma-cicavest
family:seagull-babyfirst-nappy
family:sunsafe-kids-spf30""".split())
GIF_KEYS={"family:apovital-calcium-saft-150","family:hydroderm-baby-sun-spray-100","family:hydroderm-diaper-75","family:majan-wheat-honey-135"}
def need(ok,msg):
    if not ok:raise ValueError(msg)
def fetch_static_gif(url,host):
    allowed={host};need(host in {"www.davacenter.com","lifepulsepharma.com"},"GIF host not authorized")
    opener=build_opener(d.RestrictedRedirect(allowed))
    with opener.open(Request(d.normalized(url,allowed),headers={"User-Agent":"MANO product reference review/1.0","Accept":"image/gif"}),timeout=15) as res:
        final=d.normalized(res.geturl(),allowed)
        need(res.headers.get_content_type()=="image/gif","not a GIF")
        raw=res.read(d.MAX_BYTES+1)
    need(32<len(raw)<=d.MAX_BYTES,"image size limit")
    with Image.open(io.BytesIO(raw)) as im:
        w,h=im.size
        need(im.format=="GIF" and im.n_frames==1 and min(w,h)>=120 and w*h<=20_000_000,"animated or invalid GIF")
        im.verify()
    return raw,"GIF",w,h,final
def main(out):
    doc=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261206-consolidated-discovery.json").read_text())
    candidates={}
    for u in doc["units"]:
        for c in u["candidates"]:
            k=c["productKey"];p=urlsplit(c["url"])
            if k in KEYS and p.hostname=="sabads.com" and re.fullmatch(r"/api/v1/media/[A-Z0-9]{26}/(?:variants/product_main|original)",p.path):
                candidates.setdefault(k,[]).append((c,urlunsplit(("https","api.sabads.com",p.path,p.query,"")),"host_correction"))
            elif k in GIF_KEYS and p.path.lower().endswith(".gif"):
                candidates.setdefault(k,[]).append((c,c["url"],"single_frame_gif"))
    need(set(candidates)==KEYS|GIF_KEYS,"recovery scope mismatch")
    out.mkdir(parents=True,exist_ok=False);(out/"originals").mkdir()
    Image.MAX_IMAGE_PIXELS=20_000_000
    rows=[]
    for k,options in sorted(candidates.items()):
        r=dict(productKey=k,status="not_acquired",attempts=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
        for c,url,mode in options[:3]:
            try:
                need(all(c.get(f) is False for f in ("photoApproved","labelVerified","clinicalApproved","bytesAcquired")),"invalid candidate")
                if mode=="host_correction":raw,fmt,w,h,final=d.acquire(url,"sabads.com")
                else:raw,fmt,w,h,final=fetch_static_gif(url,urlsplit(c["page"]).hostname)
                ext="gif" if fmt=="GIF" else d.FORMATS[fmt]
                file="originals/"+k.replace(":","--")+"."+ext
                (out/file).write_bytes(raw)
                r.update(status="candidate_unreviewed",sourcePage=c["page"],sourceImageUrl=c["url"],attemptedImageUrl=url,finalUrl=final,recoveryMode=mode,file=file,format=fmt,width=w,height=h,bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest())
                break
            except (OSError,ValueError,Image.DecompressionBombError) as e:
                r["attempts"].append(dict(url=url,errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:200]))
            finally:time.sleep(1)
        rows.append(r)
    counts=Counter(r["status"] for r in rows)
    report=dict(schemaVersion=1,mode="unverified_originals_only",attemptedUnits=len(rows),originalFilesAcquired=counts["candidate_unreviewed"],failed=counts["not_acquired"],approvedPhotos=0,rows=rows)
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"},indent=2))
if __name__=="__main__":
    import sys
    out=Path(sys.argv[1]).resolve();need(ROOT not in out.parents and out!=ROOT,"output must stay outside repository");main(out)
