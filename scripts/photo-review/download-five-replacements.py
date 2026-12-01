import json,hashlib,urllib.request,urllib.error,urllib.parse,time
from html.parser import HTMLParser
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageOps
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl): return None
class ProductMeta(HTMLParser):
    def __init__(self): super().__init__(); self.images=[]
    def handle_starttag(self,tag,attrs):
        d=dict(attrs)
        if tag=="meta" and d.get("property") in ("og:image","og:image:secure_url") and d.get("content"): self.images.append(d["content"])
root=Path(__file__).resolve().parents[2]
rows=json.loads((root/"scripts/photo-review/five-replacement-sources.json").read_text())
assert len(rows)==5 and {r["id"] for r in rows}=={"nan-optipro-1","guigoz-1","biomil-soy","bebelac-1","bebelac-comfort"}
hosts={"rx1.ir","genesabz.com","daroohome.com","daroosell.com"}
opener=urllib.request.build_opener(NoRedirect())
Image.MAX_IMAGE_PIXELS=16000000
out=root/"replacement-photo-candidates";out.mkdir(exist_ok=True)
blocked=set();report=[]
def fetch(url,accept,limit):
    p=urllib.parse.urlsplit(url)
    assert p.scheme=="https" and p.hostname in hosts and not p.username and not p.password and p.port is None
    with opener.open(urllib.request.Request(url,headers={"User-Agent":"MANOKid-photo-review/1.0","Accept":accept}),timeout=20) as response:
        assert response.status==200
        data=response.read(limit+1)
        assert len(data)<=limit
        return data,response.headers.get_content_type()
for r in rows:
    rec={**r,"status":"not_attempted","identity":"pending"};url=r["url"];host=urllib.parse.urlsplit(url).hostname
    if host not in blocked:
        try:
            if r["type"]=="page":
                page,ct=fetch(url,"text/html",4*1024*1024);assert ct=="text/html"
                parser=ProductMeta();parser.feed(page.decode("utf-8",errors="replace"))
                url=next(u for u in parser.images if urllib.parse.urlsplit(u).hostname==host)
            rec["source"]=url
            raw,ct=fetch(url,"image/jpeg,image/png,image/webp",8*1024*1024);assert ct in ("image/jpeg","image/png","image/webp")
            with Image.open(BytesIO(raw)) as im:
                assert im.format in ("JPEG","PNG","WEBP") and min(im.size)>=300 and im.width*im.height<=16000000
                im.load()
                pic=ImageOps.exif_transpose(im).convert("RGBA")
                pic.thumbnail((608,608),Image.Resampling.LANCZOS)
                canvas=Image.new("RGB",(640,640),"white")
                canvas.paste(pic,((640-pic.width)//2,(640-pic.height)//2),pic)
            dest=out/"candidates"/r["category"]/(r["id"]+".webp");dest.parent.mkdir(parents=True,exist_ok=True)
            canvas.save(dest,"WEBP",quality=88,method=6)
            rec.update(status="downloaded_candidate",originalSha256=hashlib.sha256(raw).hexdigest(),normalizedSha256=hashlib.sha256(dest.read_bytes()).hexdigest(),bytes=dest.stat().st_size)
        except urllib.error.HTTPError as e:
            rec.update(status="failed",reason="HTTP "+str(e.code))
            if e.code in (401,403,429): blocked.add(host)
        except Exception as e: rec.update(status="failed",reason=str(e)[:180] or type(e).__name__)
        time.sleep(1.2)
    report.append(rec);print(rec["id"],rec["status"],rec.get("source",""),rec.get("reason",""),flush=True)
(out/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False))
print("Downloaded",sum(r["status"]=="downloaded_candidate" for r in report),"/",len(report),"replacement candidates; visual verification still required.")
