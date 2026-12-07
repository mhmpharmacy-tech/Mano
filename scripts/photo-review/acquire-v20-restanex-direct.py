"""Acquire only the visually inspected Restanex packshot; private candidate."""
import hashlib, importlib.util, json, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
KEY="family:restanex-sina-nasal-20"
HOST="darunet.com"
PAGE="https://darunet.com/drugs/اسپری-بینی-رستانکس-20-میلی-لیتر-سینادارو/"
URL="https://darunet.com/wp-content/uploads/2024/04/اسپری-بینی-رستانکس-20-میلی-لیتر-سینادارو-1.jpg"
def run(out):
    spec=importlib.util.spec_from_file_location("acquire",Path(__file__).with_name("acquire-discovered-catalog-batch0.py"))
    a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
    catalog={r["key"]:r for r in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text(encoding="utf-8"))["items"]}
    ident=catalog[KEY]["reportedIdentity"]
    if ident["strength"]!="0.05%" or ident["pack"]!="20 میلی‌لیتر":raise ValueError("catalog identity changed")
    if ROOT==out or ROOT in out.parents:raise ValueError("external output required")
    (out/"originals").mkdir(parents=True,exist_ok=False)
    r=dict(productKey=KEY,sourcePage=PAGE,sourceImageUrl=URL,expectedIdentity=ident,sourceVisualReview="Restanex 20 mL Mometasone 0.05% Sina Darou visible on bottle and carton; verify acquired bytes independently",status="not_acquired",photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,reusePermission="not_verified")
    try:
        raw,fmt,w,h,final=a.acquire(URL,HOST)
        if (w,h)!=(700,700):raise ValueError("source dimensions changed; review again")
        digest=hashlib.sha256(raw).hexdigest()
        if digest in {"c022200a5fe680f728f363e3897232c38ff4f087be26d7f330eda8549b708c00","90366ab60cc5494989a82bb1ddeac97c264e806058739e7b97469044d50156fa"}:raise ValueError("known generic image")
        name="originals/"+KEY.replace(":","--")+"."+a.FORMATS[fmt]
        (out/name).write_bytes(raw)
        r.update(status="candidate_unreviewed",finalUrl=final,file=name,sha256=digest,width=w,height=h)
    except (OSError,ValueError) as e:r["error"]=str(e)[:200]
    report=dict(mode="private_unverified_candidates",attemptedProducts=1,originalFilesAcquired=int("file" in r),approvedPhotos=0,rows=[r])
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":run(Path(sys.argv[1]).resolve())
