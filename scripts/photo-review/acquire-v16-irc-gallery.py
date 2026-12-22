"""Bounded retrieval of public package-gallery links from exact Pillix records.
Never interpret attachment links as approval, current authorization or label verification."""
import hashlib, importlib.util, json, re, sys, time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
def load(name,file):
    s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
discovery=load("discovery","discover-catalog-image-links.py")
acquisition=load("acquisition","acquire-discovered-catalog-batch0.py")
acquisition.HOSTS.add("irc.fda.gov.ir")
ATTACH=re.compile(r"https://irc[.]fda[.]gov[.]ir/AttachmentApi/LoadAttachment[?]id=[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")
def textnorm(s):
    return " ".join(s.replace("\u200c"," ").replace("ي","ی").replace("ك","ک").split())
class Gallery(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.gallery=False;self.pack=False;self.closed=False;self.ignore=0;self.urls=[]
    def handle_data(self,data):
        if self.ignore or self.closed:return
        t=textnorm(data)
        if t=="گالری تصاویر دارو":self.gallery=True;self.pack=False
        elif self.gallery and t=="بسته بندی":self.pack=True
        elif self.gallery and t=="شکل ظاهری":self.pack=False
        elif self.gallery and t in ("دیدگاه ها","داروهای مشابه","طبقه بندی ATC","جستجوی دارو در نزدیکترین داروخانه"):
            self.closed=True;self.pack=False
    def handle_starttag(self,tag,attrs):
        if tag in ("script","style"):self.ignore+=1;return
        if self.ignore or self.closed or not self.gallery or not self.pack:return
        allowed=("href",) if tag=="a" else ("src","data-src","data-original") if tag=="img" else ()
        for k,v in attrs:
            if k in allowed and isinstance(v,str) and ATTACH.fullmatch(v) and v not in self.urls:
                self.urls.append(v)
    def handle_endtag(self,tag):
        if tag in ("script","style") and self.ignore:self.ignore-=1
def package_links(html):
    p=Gallery();p.feed(html)
    return p.urls[:3] if p.closed else []
def run(out):
    doc=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261207-v16-finalization-batch.json").read_text(encoding="utf-8"))
    catalog={x["key"]:x for x in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    rows=doc["ircRows"]
    if len(rows)!=19 or len({r["productKey"] for r in rows})!=len(rows):raise ValueError("unexpected scope")
    scope=json.loads((ROOT/"src/data/clinical-rules/owner-catalog-scope-v71.json").read_text())
    excluded=set(scope["excludedKeys"])
    rows=[r for r in rows if r["productKey"] not in excluded]
    out.mkdir(parents=True,exist_ok=False);(out/"originals").mkdir()
    Image.MAX_IMAGE_PIXELS=20_000_000
    results=[]
    for item in rows:
        k=item["productKey"];page=item["page"]
        if k not in catalog or catalog[k]["group"]!="medicine" or not re.fullmatch(r"family:[a-z0-9_-]+",k) or not re.fullmatch(r"https://pillix[.]ir/medicine/med-[a-z0-9]+/?",page):raise ValueError("invalid target")
        if any(item.get(f) is not False for f in ("photoApproved","labelVerified","clinicalApproved","bytesAcquired")):raise ValueError("invalid approval")
        r=dict(productKey=k,page=page,scope=item["scope"],status="not_acquired",candidateLinks=[],errors=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
        try:
            html=discovery.fetch(page)
            r["candidateLinks"]=package_links(html)
            # One successful file per group, with bounded retries. Never relax the endpoint or redirect allowlist.
            for url in r["candidateLinks"]:
                try:
                    raw,fmt,w,h,final=acquisition.acquire(url,"irc.fda.gov.ir")
                    if final!=url or not ATTACH.fullmatch(final):raise ValueError("unexpected attachment redirect")
                    digest=hashlib.sha256(raw).hexdigest()
                    if digest=="c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00":raise ValueError("known site icon")
                    name="originals/"+k.replace(":","--")+"."+acquisition.FORMATS[fmt]
                    (out/name).write_bytes(raw)
                    r.update(status="candidate_unreviewed",sourceImageUrl=url,finalUrl=final,file=name,sha256=digest,width=w,height=h,format=fmt,bytes=len(raw))
                    break
                except (OSError,ValueError,Image.DecompressionBombError) as e:
                    r["errors"].append(dict(url=url,errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:180]))
                finally:time.sleep(1)
        except (OSError,ValueError,LookupError) as e:
            r["errors"].append(dict(errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:180]))
        results.append(r);time.sleep(1)
    report=dict(schemaVersion=1,mode="unverified_originals_only",attemptedUnits=len(results),groupsWithGalleryLinks=sum(bool(r["candidateLinks"]) for r in results),originalFilesAcquired=sum("file" in r for r in results),uniqueOriginalDigests=len({r["sha256"] for r in results if "sha256" in r}),approvedPhotos=0,rows=results)
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":
    out=Path(sys.argv[1]).resolve()
    if ROOT in out.parents or out==ROOT:raise ValueError("external output required")
    run(out)
