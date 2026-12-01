import hashlib, json, time, re, urllib.request, urllib.error, urllib.parse
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageOps
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None
root = Path(__file__).resolve().parents[2]
rows = [line.split("|") for line in (root/"scripts/photo-review/remaining-sources.txt").read_text().splitlines() if line]
catalog = json.loads((root/"src/data/catalog-review/pediatric-products.json").read_text())
allowed = {(c["id"],p["id"]) for c in catalog["categories"] for p in c["products"]}
assert len(rows)==29 and len({(c,p) for c,p,u in rows})==29
assert all((c,p) in allowed and re.fullmatch(r"[a-z0-9_-]+", c) and re.fullmatch(r"[a-z0-9_-]+",p) for c,p,u in rows)
opener=urllib.request.build_opener(NoRedirect())
out=root/"remaining-photo-candidates"
out.mkdir(exist_ok=True)
report=[]
blocked=set()
hashes=set()
Image.MAX_IMAGE_PIXELS=16000000
for cat, pid, url in rows:
    host=urllib.parse.urlsplit(url).hostname
    rec={"category":cat,"id":pid,"source":url,"status":"not_attempted","identity":"pending"}
    if host not in blocked:
        try:
            assert urllib.parse.urlsplit(url).scheme=="https"
            req=urllib.request.Request(url,headers={"User-Agent":"MANOKid-photo-review/1.0","Accept":"image/jpeg,image/webp,image/png"})
            with opener.open(req,timeout=12) as resp:
                if resp.status!=200 or resp.headers.get_content_type() not in ("image/jpeg","image/png","image/webp"):
                    raise ValueError("unexpected response type")
                data=resp.read(8*1024*1024+1)
            if len(data)>8*1024*1024: raise ValueError("oversized source")
            with Image.open(BytesIO(data)) as im:
                if im.format not in ("JPEG","PNG","WEBP") or im.width*im.height>16000000 or min(im.size)<150:
                    raise ValueError("invalid image")
                im.load()
                rgb=ImageOps.exif_transpose(im).convert("RGBA")
                rgb.thumbnail((608,608),Image.Resampling.LANCZOS)
                canvas=Image.new("RGB",(640,640),"white")
                canvas.paste(rgb,((640-rgb.width)//2,(640-rgb.height)//2),rgb)
            sha=hashlib.sha256(data).hexdigest()
            if sha in hashes: raise ValueError("duplicate")
            dest=out/"candidates"/cat/(pid+".webp")
            dest.parent.mkdir(parents=True,exist_ok=True)
            canvas.save(dest,"WEBP",quality=88,method=6)
            hashes.add(sha)
            rec.update(status="downloaded_candidate",originalSha256=sha,normalizedSha256=hashlib.sha256(dest.read_bytes()).hexdigest(),bytes=dest.stat().st_size)
        except urllib.error.HTTPError as e:
            rec.update(status="failed",reason="HTTP "+str(e.code))
            if e.code in (401,403,429): blocked.add(host)
        except Exception as e: rec.update(status="failed",reason=str(e)[:180])
        print(pid,rec["status"],rec.get("reason",""),flush=True)
        time.sleep(1.2)
    else: rec.update(reason="host access denied or rate limited")
    report.append(rec)
(out/"report.json").write_text(json.dumps(report,indent=2))
print("Downloaded",sum(r["status"]=="downloaded_candidate" for r in report),"/",len(report),"unverified candidates")
