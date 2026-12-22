"""Recover three missing V21 units from visually inspected alternate direct image URLs."""
import hashlib, importlib.util, json, sys
from pathlib import Path
from urllib.parse import urlsplit
from collections import Counter
ROOT=Path(__file__).resolve().parents[2]
ROWS=[
 ("base:irox-nappy-cream-20","https://www.davacenter.com/product/کرم-محافظ-پای-بچه-ایروکس-حاوی-10-درصد-زین/","https://www.davacenter.com/wp-content/uploads/2022/05/71-1.jpg","Label 20% zinc, 90 g, pre nappy cream; URL slug is misleading, not 10%."),
 ("family:aptamil-ha1-400","https://daroubank.com/product/aptamil-ha-1/","https://daroubank.com/wp-content/uploads/2023/10/APTAMIL-HA-1.png","Iranian bilingual HA1 Prosyneo; exact weight needs label confirmation."),
 ("family:majan-grains-date","https://sabads.com/product/پوره-ماجان-با-طعم-چند-غله-و-خرما/","https://api.sabads.com/api/v1/media/01KXWKSWJS6K1DTMS4WJTGXF6A/variants/product_main","Majan multigrain dates, ready to eat, 135 g visible."),
]
def run(out):
    spec=importlib.util.spec_from_file_location("acquire",Path(__file__).with_name("acquire-discovered-catalog-batch0.py"))
    a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
    a.HOSTS.add("daroubank.com")
    catalog={r["key"]:r for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    if out==ROOT or ROOT in out.parents:raise ValueError("external output required")
    (out/"originals").mkdir(parents=True,exist_ok=False)
    rows=[]
    for key,page,url,notes in ROWS:
        if key not in catalog:raise ValueError("unknown key")
        r=dict(productKey=key,sourcePage=page,sourceImageUrl=url,sourceVisualReview=notes,status="not_acquired",photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
        try:
            raw,fmt,w,h,final=a.acquire(url,urlsplit(page).hostname)
            digest=hashlib.sha256(raw).hexdigest()
            if digest in {"c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00","90366ab60cc5494989a82bb1ddeac97c264e806058739e7b97469044d50156fa"}:raise ValueError("generic image")
            if min(w,h)<300:raise ValueError("insufficient resolution")
            file="originals/"+key.replace(":","--")+"."+a.FORMATS[fmt]
            (out/file).write_bytes(raw)
            r.update(status="candidate_unreviewed",finalUrl=final,file=file,sha256=digest,width=w,height=h)
        except (OSError,ValueError) as e:r["error"]=str(e)[:200]
        rows.append(r)
    counts=Counter(r["sha256"] for r in rows if "sha256" in r)
    for r in rows:
        if counts.get(r.get("sha256"),0)>1:r["status"]="duplicate_needs_identity_review"
    report=dict(mode="private_unverified_candidates",attemptedUnits=len(rows),originalFilesAcquired=sum("file" in r for r in rows),approvedPhotos=0,rows=rows)
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":run(Path(sys.argv[1]).resolve())
