"""Manufacturer card discovery, fail closed, private candidates only."""
import hashlib, importlib.util, json, re, sys, unicodedata
from collections import Counter
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[2]
HOST="www.alhavipharma.com"
PAGE="https://www.alhavipharma.com/kids/"
TARGETS={"ادوی کید":"family:adwikid-alhavi","زادی کید":"family:zadikid-alhavi","کیدوفست":"family:kidofast-alhavi-120"}
# Only exact, previously observed manufacturer thumbnail paths may be expanded.
THUMBNAILS={
    "family:adwikid-alhavi":"Advikid-final-1-300x188.png",
    "family:zadikid-alhavi":"zadikid-final-cover-1-300x188.png",
    "family:kidofast-alhavi-120":"Kidofast-final-cover-1-300x187.png",
}
def resolution_options(key,url):
    expected="https://"+HOST+"/wp-content/uploads/2025/06/"+THUMBNAILS.get(key,"")
    if url!=expected:return [url]
    return [re.sub(r"-300x(?:187|188)(?=\.png$)","",url),url]

def norm(s):
    return "".join(c for c in unicodedata.normalize("NFKC",s).replace("ي","ی").replace("ك","ک") if not c.isspace() and c not in "\u200c\u200f\u200e")
def load(name,file):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def urls(node):
    out=[]
    for im in node.find_all("img"):
        for attr in ("data-src","data-lazy-src","src"):
            raw=im.get(attr)
            if not isinstance(raw,str):continue
            u=urljoin(PAGE,raw);p=urlsplit(u)
            if p.scheme!="https" or p.hostname!=HOST or p.username or p.password or p.port not in (443,None):continue
            if not re.search(r"\.(?:png|jpe?g|webp)$",p.path,re.I):continue
            if re.search(r"logo|icon|banner|placeholder|avatar|sprite|social|opengraph",p.path,re.I):continue
            if u not in out:out.append(u)
    return out
def cards(html):
    soup=BeautifulSoup(html,"html.parser")
    headings=soup.find_all(re.compile(r"^h[1-6]$"))
    result={}
    for title,key in TARGETS.items():
        matches=[h for h in headings if norm(h.get_text())==norm(title)]
        candidates=[]
        if len(matches)==1:
            for parent in list(matches[0].parents)[:7]:
                if parent.name in ("body","html","[document]"):break
                hs=parent.find_all(re.compile(r"^h[1-6]$"))
                if len(hs)!=1:break
                found=urls(parent)
                if found:
                    if len(found)==1:candidates=found
                    break
        result[key]=candidates
    counts=Counter(u for values in result.values() for u in values)
    return {k:[u for u in values if counts[u]==1] for k,values in result.items()}
def self_test():
    sample='<section><div><img src="/advikid.png"><h3>ادوی کید</h3></div><div><h3>زادی کید</h3><img src="/zadikid.jpg"></div><div><h3>کیدوفست</h3><img src="/logo.png"></div></section>'
    r=cards(sample)
    assert r["family:adwikid-alhavi"]==["https://www.alhavipharma.com/advikid.png"]
    assert r["family:zadikid-alhavi"]==["https://www.alhavipharma.com/zadikid.jpg"]
    assert not r["family:kidofast-alhavi-120"]
    assert not cards('<div><h3>ادوی کید</h3><h3>زادی کید</h3><img src="/wrong.png"></div>')["family:adwikid-alhavi"]
    assert not cards('<div><h3>ادوی کید</h3><img src="https://other.example/a.png"></div>')["family:adwikid-alhavi"]
    assert not cards('<div><h3>ادوی کید</h3><img src="/same.png"></div><div><h3>زادی کید</h3><img src="/same.png"></div>')["family:adwikid-alhavi"]
    assert not cards('<div><h3>ادوی کید</h3><img src="/one.png"><img src="/two.png"></div>')["family:adwikid-alhavi"]
    thumb="https://www.alhavipharma.com/wp-content/uploads/2025/06/Kidofast-final-cover-1-300x187.png"
    assert resolution_options("family:kidofast-alhavi-120",thumb)==[thumb.replace("-300x187",""),thumb]
    assert resolution_options("family:adwikid-alhavi",thumb)==[thumb]
    assert resolution_options("family:kidofast-alhavi-120",thumb+"?other=1")==[thumb+"?other=1"]
    print("Manufacturer card self-test passed")
def run(out):
    self_test()
    d=load("discovery","discover-catalog-image-links.py")
    a=load("acquisition","acquire-discovered-catalog-batch0.py")
    d.HOSTS.add(HOST);a.HOSTS.add(HOST)
    catalog={r["key"]:r for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    if not set(TARGETS.values())<=catalog.keys():raise ValueError("unknown keys")
    if ROOT==out or ROOT in out.parents:raise ValueError("external output required")
    (out/"originals").mkdir(parents=True,exist_ok=False)
    error=None
    try:candidates=cards(d.fetch(PAGE))
    except (OSError,ValueError,LookupError) as e:
        candidates={};error=str(e)[:200]
    rows=[]
    for title,key in TARGETS.items():
        r=dict(productKey=key,manufacturerPage=PAGE,heading=title,expectedIdentity=catalog[key]["reportedIdentity"],candidateUrls=candidates.get(key,[]),status="not_acquired",photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
        if error:r["error"]=error
        r["attempts"]=[]
        r["resolutionVerified"]=False
        options=[(source,u) for source in r["candidateUrls"] for u in resolution_options(key,source)]
        for source,url in options:
            try:
                raw,fmt,w,h,final=a.acquire(url,HOST)
                digest=hashlib.sha256(raw).hexdigest()
                if digest in {"c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00","90366ab60cc5494989a82bb1ddeac97c264e806058739e7b97469044d50156fa"}:raise ValueError("known generic image")
                if source!=url and (w<=300 or h<=188):raise ValueError("full-size path did not provide higher resolution")
                name="originals/"+key.replace(":","--")+"."+a.FORMATS[fmt]
                (out/name).write_bytes(raw)
                r.update(status="candidate_unreviewed",sourceImageUrl=url,cardThumbnailUrl=source,finalUrl=final,file=name,sha256=digest,width=w,height=h,resolutionVerified=(source!=url and w>300 and h>188))
                r["attempts"].append(dict(url=url,result="acquired"))
                break
            except (OSError,ValueError) as e:r["attempts"].append(dict(url=url,error=str(e)[:200]))
        rows.append(r)
    counts=Counter(r["sha256"] for r in rows if "sha256" in r)
    for r in rows:
        if counts.get(r.get("sha256"),0)>1:r["status"]="duplicate_needs_identity_review"
    report=dict(mode="private_unverified_candidates",attemptedProducts=len(rows),originalFilesAcquired=sum("file" in r for r in rows),approvedPhotos=0,rows=rows)
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":
    if sys.argv[1]=="--self-test":self_test()
    else:run(Path(sys.argv[1]).resolve())
