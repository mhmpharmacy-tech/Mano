"""Retry only unresolved discovery units, excluding category pages and already attempted sources.
Prefer alternate exact product pages, retry Unicode failures with corrected URL encoding.
"""
import importlib.util,json,sys
from pathlib import Path
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("discover",Path(__file__).with_name("discover-catalog-image-links.py"))
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
d.HOSTS.update({"witalife.com","nariix.com","www.parsilact.com","www.highshop.ir","lifepulsepharma.com","www.daromaroo.com","khayyampharmacy.com"})
report=json.loads((ROOT/"docs/review/catalog-photo-discovery/20261206-consolidated-discovery.json").read_text())
queue=json.loads(Path(sys.argv[1]).read_text())
def key(r):return json.dumps(r["group"],ensure_ascii=False,separators=(",",":"))
missing={key(u):u for u in report["units"] if not u["candidates"]}
assert len(missing)==130
# Fresh exact-product source pages, independently checked in web search.
alternatives={
"base:bsk-liposofer":["https://www.davacenter.com/product/bsk-iron-drops-30ml/"],
"base:bebelac-comfort":["https://daroomaroo.com/product/%D8%B4%DB%8C%D8%B1-%D8%AE%D8%B4%DA%A9-%D8%A8%D8%A8%D9%84%D8%A7%DA%A9-%DA%A9%D8%A7%D9%85%D9%81%D9%88%D8%B1%D8%AA-bebelac-comfort-milk-powder/"],
"base:aptamil-2":["https://www.daromaroo.com/product/%D8%B4%DB%8C%D8%B1-%D8%AE%D8%B4%DA%A9-%D8%A2%D9%BE%D8%AA%D8%A7%D9%85%DB%8C%D9%84-%DB%B2-%D9%86%D9%88%D8%AA%D8%B1%DB%8C%D8%B4%DB%8C%D8%A7-%D9%85%D9%86%D8%A7%D8%B3%D8%A8-%D8%B4%DB%8C%D8%B1%D8%AE%D9%88/"],
"base:eurhovital-kinder-multivitamin":["https://digionlinepharmacy.com/product/kinder-multivitamin/","https://www.davacenter.com/product/eurho-vital-kinder-multivitaminsaft-200/","https://ebneyamin.ir/Store/eurho-vital-new-kinder-multivitaminsaft-200-ml/"]
}
selected=[]
for u in queue["units"]:
    old=missing.get(key(u))
    if not old:continue
    attempted={a["page"] for a in old["attempts"] if a.get("errorType")!="UnicodeEncodeError"}
    for m in u["members"]:
        m["productPages"]=[p for p in list(dict.fromkeys(alternatives.get(m["key"],[])+m["productPages"])) if p not in attempted and not any(x in urlparse(p).path.lower() for x in ("/product-category/","/brand/","/category/","/c/"))]
    selected.append(u)
queue["units"]=selected
assert len(selected)==130
r=d.run(queue,80,int(sys.argv[3]))
r["scope"]="retry unresolved units only; alternate exact-product page or Unicode normalization"
Path(sys.argv[2]).write_text(json.dumps(r,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps({k:v for k,v in r.items() if k!="rows"},indent=2))
