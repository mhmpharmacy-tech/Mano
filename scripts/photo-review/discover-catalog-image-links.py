"""Discover product-image candidates from already registered product pages, without uploading image bytes."""
import argparse, json, re, time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse, urlsplit, urlunsplit, quote
from urllib.request import HTTPRedirectHandler, Request, build_opener

HOSTS={"pillix.ir","www.davacenter.com","ebneyamin.ir","sabads.com","daroomaroo.com","payadaroo.com","digionlinepharmacy.com","darunex.com","darunet.com","hakimanteb.com","bsk.ir","daroohome.com","www.nestle.ir","www.daroosazi.com","asamdaroo.com","iroxcare.com","mer30daru.com","hivaj.com","kimiakalarazi.com","shafacenter.com","www.ramin24.com","rx1.ir","darumika.com","multikade.ir","daroozhi.com","genesabz.com","firooz.com","farabiotic.com"}
PLACEHOLDER=re.compile(r"(?:molecule|placeholder|no[-_]?image|default[-_]?image|favicon|logo|banner|sprite|avatar)",re.I)
MAX_PAGE=2*1024*1024
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def valid_url(url):
    try:
        p=urlparse(url)
        return p.scheme=="https" and bool(p.hostname) and p.port in (None,443) and not p.username and not p.password
    except (TypeError,ValueError): return False

class Metadata(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title=""
        self.in_title=False
        self.ld=None
        self.products=[]
        self.images=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="title": self.in_title=True
        if tag=="script" and a.get("type","").lower()=="application/ld+json": self.ld=[]
        if tag=="meta" and (a.get("property") or a.get("name")) in ("og:image","og:image:secure_url","twitter:image"):
            if a.get("content"): self.images.append((a["content"],"page_metadata"))
    def handle_data(self,data):
        if self.in_title:self.title+=data
        if self.ld is not None:self.ld.append(data)
    def handle_endtag(self,tag):
        if tag=="title":self.in_title=False
        if tag=="script" and self.ld is not None:
            try: self.products.extend(product_nodes(json.loads("".join(self.ld))))
            except (ValueError,TypeError):pass
            self.ld=None

def product_nodes(obj):
    if isinstance(obj,list):
        for x in obj:yield from product_nodes(x)
    elif isinstance(obj,dict):
        kind=obj.get("@type",[])
        if "Product" in ([kind] if isinstance(kind,str) else kind or []):yield obj
        if "@graph" in obj:yield from product_nodes(obj["@graph"])

def image_values(obj):
    if isinstance(obj,str):yield obj
    elif isinstance(obj,list):
        for x in obj:yield from image_values(x)
    elif isinstance(obj,dict):
        for k in ("url","contentUrl"):
            if isinstance(obj.get(k),str):yield obj[k]

def parse(page,html):
    m=Metadata()
    m.feed(html)
    candidates=[]
    # Product JSON-LD images first; do not infer identity from filenames.
    for p in m.products:
        for img in image_values(p.get("image")):
            candidates.append((img,"product_jsonld",str(p.get("name") or "")[:200]))
    candidates.extend((img,kind,"") for img,kind in m.images)
    seen=set()
    out=[]
    for raw,kind,name in candidates:
        url=urljoin(page,raw)
        if not valid_url(url) or PLACEHOLDER.search(urlparse(url).path) or url in seen:continue
        seen.add(url)
        out.append(dict(url=url,sourceKind=kind,reportedProductName=name,photoApproved=False,labelVerified=False,clinicalApproved=False,bytesAcquired=False))
    return dict(pageTitle=m.title.strip()[:300],candidates=out[:6])

def request_url(page):
    """Match the actual HTTP request, including encoded Persian paths and no fragment."""
    parts=urlsplit(page)
    return urlunsplit((parts.scheme,parts.netloc,quote(parts.path,safe="/%:@!$&'()*+,;=-._~"),quote(parts.query,safe="%=&/:?+,-._~"),""))

def fetch(page):
    if not valid_url(page) or urlparse(page).hostname not in HOSTS:raise ValueError("unapproved page")
    encoded=request_url(page)
    req=Request(encoded,headers={"User-Agent":"MANO catalog reference audit/1.0","Accept":"text/html,application/xhtml+xml"})
    with build_opener(NoRedirect()).open(req,timeout=12) as res:
        if res.headers.get_content_type() not in ("text/html","application/xhtml+xml"):raise ValueError("not a product HTML page")
        raw=res.read(MAX_PAGE+1)
        if len(raw)>MAX_PAGE:raise ValueError("page size limit")
        return raw.decode(res.headers.get_content_charset() or "utf-8",errors="replace")

def run(queue,limit,offset=0):
    # At most one page per product group per pass; choose existing non-directory pages first.
    pages=defaultdict(list)
    for unit in queue["units"]:
        if unit.get("activeStatus",unit["status"])!="needs_source":continue
        if unit.get("activePublishedVisualKeys"):continue
        allowed=set(unit.get("activeReviewKeys",[m["key"] for m in unit["members"]]))
        choices=[(member["key"],u) for member in unit["members"] if member["key"] in allowed for u in member["productPages"]
                 if valid_url(u) and urlparse(u).hostname in HOSTS and urlparse(u).path not in ("","/")]
        choices.sort(key=lambda t:(urlparse(t[1]).hostname=="pillix.ir",t[0],t[1]))
        if choices:
            key,page=choices[0]
            pages[urlparse(page).hostname].append((key,page,unit["group"]))
    selected=defaultdict(list)
    n=0
    eligible=sum(len(v) for v in pages.values())
    # Stable round-robin ordering, partitioned without repeating the first batch.
    for i in range(max((len(v) for v in pages.values()),default=0)):
        for host,rows in sorted(pages.items()):
            if i>=len(rows) or n>=offset+limit:continue
            if n>=offset:selected[host].append(rows[i])
            n+=1
        if n>=offset+limit:break
    def host_worker(rows):
        out=[]
        cache={}
        for key,page,group in rows:
            if page not in cache:
                try:cache[page]=parse(page,fetch(page))
                except (OSError,ValueError,LookupError) as e:
                    cache[page]={"errorType":type(e).__name__,"httpStatus":getattr(e,"code",None),"candidates":[]}
                time.sleep(1.0)
            out.append(dict(productKey=key,group=group,page=page,**cache[page]))
        return out
    with ThreadPoolExecutor(max_workers=4) as pool:
        rows=[r for batch in pool.map(host_worker,selected.values()) for r in batch]
    return dict(schemaVersion=1,mode="unverified_source_metadata_only",eligibleGroups=eligible,offset=offset,attemptedGroups=len(rows),
                groupsWithCandidateLinks=sum(bool(r["candidates"]) for r in rows),imageFilesAcquired=0,rows=rows)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("queue",type=Path);p.add_argument("out",type=Path)
    p.add_argument("--limit",type=int,default=80)
    p.add_argument("--offset",type=int,default=0)
    a=p.parse_args()
    if not 1<=a.limit<=80:raise SystemExit("limit must be 1..80")
    if a.offset<0:raise SystemExit("offset must be nonnegative")
    report=run(json.loads(a.queue.read_text()),a.limit,a.offset)
    a.out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"},indent=2))
