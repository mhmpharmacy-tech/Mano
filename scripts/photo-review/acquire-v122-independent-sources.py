import hashlib, importlib.util, json, os, re, subprocess, threading, time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit,unquote,urljoin
from html.parser import HTMLParser
from PIL import Image
ROOT=Path.cwd()
q=json.loads((ROOT/'docs/review/catalog-photo-discovery/20261208-v122-independent-source-review.json').read_text())
assert len(q['rows'])==len({r['key'] for r in q['rows']})==2

products=json.loads((ROOT/'src/data/clinical-rules/unified-product-review.json').read_text())['items']
product_keys={p['key'] for p in products}
assert len(product_keys)==len(products)
excluded=set(json.loads((ROOT/'src/data/clinical-rules/owner-catalog-scope-v71.json').read_text())['excludedKeys'])
conflicts={r['key'] for r in json.loads((ROOT/'src/data/clinical-rules/catalog-storage-brand-review.json').read_text())['identityConflicts']}
assert all(r['key'] in product_keys and r['key'] not in excluded|conflicts for r in q['rows'])
def load(name,file):
    spec=importlib.util.spec_from_file_location(name,ROOT/'scripts/photo-review'/file)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
d=load('discover','discover-catalog-image-links.py')
a=load('acquire','acquire-discovered-catalog-batch0.py')
hosts=set(q['allowedHosts']);d.HOSTS.update(hosts);a.HOSTS.update(hosts)
a.REJECTED_SOURCE_PATHS.add(('api.sabads.com','/api/v1/media/01M5W54CS720KMFVQV95S80TFX/variants/product_main/988c2121162499d5358c6c4bcabf3bda'))
Image.MAX_IMAGE_PIXELS=20_000_000
blocked=set(q['blockedHashes'])
for raw in subprocess.check_output(['git','ls-files','-z']).split(b'\0'):
    if not raw:continue
    p=Path(os.fsdecode(raw))
    if p.suffix.lower() in {'.png','.jpg','.jpeg','.webp'} and not p.is_symlink() and p.stat().st_size<30000000:
        blocked.add(hashlib.sha256(p.read_bytes()).hexdigest())
out=Path(os.environ['RUNNER_TEMP'])/'v122';(out/'originals').mkdir(parents=True)
locks=defaultdict(threading.Lock)
def bounded(url,fn,*args):
    with locks[urlsplit(url).hostname]:
        try:return fn(*args)
        finally:time.sleep(.5)
def allowed(url):
    u=urlsplit(url)
    return d.valid_url(url) and u.hostname in hosts and not re.search(r'/product-category/|/category/|/brand/|placeholder|logo|banner|avatar|/drug-type/',unquote(u.path),re.I)
class ProductGallery(HTMLParser):
    """Collect only explicit full-resolution product-gallery image attributes."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.urls=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="img":
            c=a.get("class","") or ""
            if a.get("data-large_image") or "wp-post-image" in c.split():
                for k in ("data-large_image","data-src","src"):
                    if a.get(k):self.urls.append(a[k])
        if tag=="a" and "woocommerce-product-gallery__image" in (a.get("class","") or "").split() and a.get("href"):
            self.urls.append(a["href"])
def alternate_candidates(page,html):
    gallery=ProductGallery();gallery.feed(html)
    scoped=[urljoin(page,u) for u in gallery.urls]
    metadata=[x["url"] for x in d.parse(page,html)["candidates"]]
    return list(dict.fromkeys(scoped+metadata))[:8]
def work(row):
    k=row['key'];r=dict(productKey=k,number=row['number'],name=row['name'],status='no_new_candidate',attempts=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False)
    assert re.fullmatch(r'(?:base|family):[a-z0-9_-]+',k)
    seen=set()
    for page in row['sourcePages'][:4]:
        if not allowed(page):continue
        try:
            if re.search(r'\.(png|jpe?g|webp)$',urlsplit(page).path,re.I):
                candidates=[page]
            else:
                p=bounded(page,d.fetch,page)
                candidates=alternate_candidates(page,p)
            for u in candidates:
                if u in seen or not allowed(u):continue
                seen.add(u)
                try:
                    raw,fmt,w,h,final=bounded(u,a.acquire,u,urlsplit(u).hostname)
                    digest=hashlib.sha256(raw).hexdigest()
                    if digest in blocked:raise ValueError('already held or tracked')
                    if min(w,h)<350:raise ValueError('resolution below 350 pixels')
                    file='originals/'+k.replace(':','--')+'.'+a.FORMATS[fmt]
                    (out/file).write_bytes(raw)
                    r.update(status='private_candidate_unreviewed',sourcePage=page,sourceImageUrl=final,file=file,sha256=digest,width=w,height=h)
                    return r
                except Exception as e:r['attempts'].append(dict(url=u,error=str(e)[:160]))
        except Exception as e:r['attempts'].append(dict(page=page,error=str(e)[:160]))
    return r
with ThreadPoolExecutor(max_workers=8) as pool: rows=list(pool.map(work,q['rows']))
counts=Counter(r.get('sha256') for r in rows if r.get('sha256'))
for r in rows:
    if counts.get(r.get('sha256'),0)>1:r['status']='duplicate_across_targets_hold'
report=dict(stage='V122',batch=5,attempted=2,newCandidateFiles=sum('file' in r for r in rows),statusCounts=dict(Counter(r['status'] for r in rows)),visualApproved=0,clinicalApproved=0,rows=rows)
(out/'replacement-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps({k:v for k,v in report.items() if k!='rows'}))
