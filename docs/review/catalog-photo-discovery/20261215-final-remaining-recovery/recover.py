import concurrent.futures, hashlib, io, json, pathlib, re, urllib.parse, urllib.request
from html.parser import HTMLParser
from PIL import Image
ROOT=pathlib.Path("recovered-candidates")
ROOT.mkdir(exist_ok=True)
Image.MAX_IMAGE_PIXELS=16000000
plan=json.loads(pathlib.Path("docs/review/catalog-photo-discovery/20261215-final-remaining-recovery/plan.json").read_text())
class Images(HTMLParser):
    def __init__(self): super().__init__(); self.items=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="meta" and a.get("property","").lower() in ("og:image","og:image:secure_url"): self.items.append((0,a.get("content",""),"metadata"))
        if tag=="img":
            label=(a.get("alt","")+" "+a.get("class","")).lower()
            rank=1 if any(x in label for x in ("product","woocommerce","محصول","دارو")) else 3
            for field in ("data-src","src","data-large_image"):
                if a.get(field): self.items.append((rank,a[field],label[:200]))
def urlsafe(u):
    p=urllib.parse.urlsplit(u)
    if p.scheme!="https" or not p.hostname or p.username or p.password or p.port not in (None,443): raise ValueError("Nonpublic URL")
    # Restrict downloads to public source domains and established image CDN hosts.
    allowed=("pillix.ir","daroosanj.com","daroomaroo.com","darunet.com","daroohome.com","sabads.com","daroosazi.com","artabiotic.com","asamdaroo.com","nestle.ir")
    if not any(p.hostname==d or p.hostname.endswith("."+d) for d in allowed): raise ValueError("Unlisted host")
    return urllib.parse.urlunsplit((p.scheme,p.netloc,urllib.parse.quote(urllib.parse.unquote(p.path),safe="/%:@!$&'()*+,;=-._~"),p.query,""))
class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        return super().redirect_request(req,fp,code,msg,headers,urlsafe(newurl))
opener=urllib.request.build_opener(SafeRedirect())
def retrieve(url,limit):
    req=urllib.request.Request(urlsafe(url),headers={"User-Agent":"MANO catalog reference review"})
    with opener.open(req,timeout=8) as response:
        raw=response.read(limit+1)
        if len(raw)>limit: raise ValueError("size limit")
        return raw,response.geturl()
def group(row):
    results=[]; errors=[]; seen=set()
    for member in row["members"]:
        for page in member["pages"]:
            try:
                raw,final=retrieve(page,2500000)
                parser=Images(); parser.feed(raw.decode("utf-8","replace"))
                for priority,url,label in sorted(parser.items,key=lambda x:x[0])[:20]:
                    if not url or any(x in url.lower() for x in ("logo","icon","placeholder","default","avatar","banner","no-image","noimage")): continue
                    url=urllib.parse.urljoin(final,url)
                    if url in seen: continue
                    seen.add(url)
                    try:
                        data,actual=retrieve(url,3000000)
                        with Image.open(io.BytesIO(data)) as im:
                            w,h=im.size; fmt=im.format
                            if fmt not in ("JPEG","PNG","WEBP") or min(w,h)<150 or w*h>16000000: continue
                            im.verify()
                        digest=hashlib.sha256(data).hexdigest()
                        ext={"JPEG":"jpg","PNG":"png","WEBP":"webp"}[fmt]
                        name=f'{row["group"]:02d}-{digest}.{ext}'
                        (ROOT/name).write_bytes(data)
                        results.append(dict(key=member["key"],page=page,sourceImage=actual,sha256=digest,file=name,width=w,height=h,alt=label,visualApproved=False,clinicalApproved=False))
                        if len(results)>=3: return dict(group=row["group"],candidates=results,errors=errors)
                    except Exception as e: errors.append(str(e)[:160])
            except Exception as e: errors.append(str(e)[:160])
    return dict(group=row["group"],candidates=results,errors=errors[:10])
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    results=list(pool.map(group,plan["groups"]))
(ROOT/"manifest.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
print(json.dumps([{"group":x["group"],"candidates":len(x["candidates"])} for x in results]))
print("Total candidates",sum(len(x["candidates"]) for x in results))
