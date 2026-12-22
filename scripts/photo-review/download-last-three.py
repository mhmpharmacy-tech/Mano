import hashlib,json,time,urllib.request,urllib.error,urllib.parse,re
from html.parser import HTMLParser
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageOps
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl): return None
class Meta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls=[]
    def handle_starttag(self,tag,attrs):
        d=dict(attrs)
        if tag=="meta" and d.get("property") in ("og:image","og:image:secure_url") and d.get("content"):
            self.urls.append(d["content"])
root=Path(__file__).resolve().parents[2]
rows=[s.split("|") for s in (root/"scripts/photo-review/three-alternate-sources.txt").read_text().splitlines() if s]
assert len(rows)==3
opener=urllib.request.build_opener(NoRedirect())
out=root/"last-three-photo-candidates"
out.mkdir(exist_ok=True)
report=[]
Image.MAX_IMAGE_PIXELS=16000000
hashes=set()
def fetch(url,accept,limit):
    p=urllib.parse.urlsplit(url)
    assert p.scheme=="https" and p.hostname=="ebneyamin.ir" and not p.username and not p.password and p.port is None
    with opener.open(urllib.request.Request(url,headers={"User-Agent":"MANOKid-photo-review/1.0","Accept":accept}),timeout=20) as response:
        assert response.status==200
        data=response.read(limit+1)
        assert len(data)<=limit
        return data,response.headers.get_content_type()
blocked=False
for cat,pid,page in rows:
    rec={"category":cat,"id":pid,"sourcePage":page,"status":"not_attempted","identity":"pending"}
    if not blocked:
        try:
            data,ct=fetch(page,"text/html",4*1024*1024)
            assert ct=="text/html"
            m=Meta();m.feed(data.decode("utf-8",errors="replace"))
            candidates=list(dict.fromkeys(m.urls))
            # Only an explicit product-page image, not a logo or arbitrary page image.
            def matches(u):
                p=urllib.parse.urlsplit(u)
                n=re.sub("[^a-z0-9]","",urllib.parse.unquote(p.path).lower())
                if p.hostname!="ebneyamin.ir" or "/wp-content/uploads/" not in p.path: return False
                if pid.endswith("pedilact"): return "pedilact" in n
                if pid.endswith("kidilact-zinc"): return "kidilact" in n and "zinc" in n
                return "kidilact" in n and "zinc" not in n
            url=next(u for u in candidates if matches(u))
            rec["source"]=url
            raw,ct=fetch(url,"image/jpeg,image/png,image/webp",8*1024*1024)
            assert ct in ("image/jpeg","image/png","image/webp")
            with Image.open(BytesIO(raw)) as im:
                assert im.format in ("JPEG","PNG","WEBP") and min(im.size)>=300 and im.width*im.height<=16000000
                im.load()
                pic=ImageOps.exif_transpose(im).convert("RGBA")
                pic.thumbnail((608,608),Image.Resampling.LANCZOS)
                canvas=Image.new("RGB",(640,640),"white")
                canvas.paste(pic,((640-pic.width)//2,(640-pic.height)//2),pic)
            sha=hashlib.sha256(raw).hexdigest()
            assert sha not in hashes
            hashes.add(sha)
            dest=out/"candidates"/cat/(pid+".webp")
            dest.parent.mkdir(parents=True,exist_ok=True)
            canvas.save(dest,"WEBP",quality=88,method=6)
            rec.update(status="downloaded_candidate",originalSha256=sha,normalizedSha256=hashlib.sha256(dest.read_bytes()).hexdigest(),bytes=dest.stat().st_size)
        except urllib.error.HTTPError as e:
            rec.update(status="failed",reason="HTTP "+str(e.code))
            if e.code in (401,403,429): blocked=True
        except Exception as e: rec.update(status="failed",reason=str(e)[:180] or type(e).__name__)
        time.sleep(1.5)
    report.append(rec)
    print(pid,rec["status"],rec.get("source",""),rec.get("reason",""),flush=True)
(out/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False))
print("Downloaded",sum(r["status"]=="downloaded_candidate" for r in report),"/",len(report),"unverified candidates")
