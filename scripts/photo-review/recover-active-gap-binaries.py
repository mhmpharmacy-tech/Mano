"""Recover exact-source packshot candidates, outside runtime assets.
Do not treat metadata, bytes, or dimensions as visual or clinical approval.
"""
import hashlib, importlib.util, json, sys, time
from pathlib import Path
from urllib.parse import urlparse
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
def module(name, filename):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(filename))
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
d=module("discover","discover-catalog-image-links.py")
a=module("acquire","acquire-discovered-catalog-batch0.py")
HOSTS={"www.nestle.ir","payadaroo.com","daroomaroo.com","rotbe1.ir"}
d.HOSTS.update(HOSTS);a.HOSTS.update(HOSTS)
REJECTED={
"161454f3cb566b9cfaa2dd44b6ebcc9e2387fce87962eff6265aa254e500ef0a",
"284ca13281ce1af5a5e0b9a9479b971e4c818974440a320bb5505e6c3521633e",
"00387875b8225f04d1fdd9fab21475f8ebbcb21e8071855626d65cda9f368ed5",
"636197ceb0868474bdd8df91e2709e338a32fd87ef520473bd4726ab1605cd4a",
"ce276cdfd1786218775120b340516019472ed1332965b056b61b19aaa0e53b74",
"12d91ad6e2656531ab98918757f9d9394e0217b4ddec04b7664102f28283ced5",
"8b5c815b498c76942d4df28ee07b3ccdceb8ba29204a5150c97c521bd1099ccb",
"a3f54de3f533eba889da976a6e6e635f4179f1b68f71e1f2ef11514be747eec1",
"fba4582f4f3d30dcbd9e6b29279a07c797391d730a6a93377a52bd9a8eb7e74f",
"35311e1f44b66cedb249d46b8734253e4501b595cdc8a8170e67c92cfc0c0c87"}
# Byte-pinned visual decisions from artifact 16604259140.
REJECTED.update({
    "3a43ff1a1cf0ba1c806d13d60f356ac3632717d32f96753df60a36650096fcb8",
    "a254b0bb849b26e9916ed491913c0bd55fdad4e9ec5e28d7f6fdd79e3daef00f",
    "67126ed3b71d544dc7e307b2eb65a1ce4aac4ee70f640f0ab0c875e3513f8c56",
    "d1f9f1ed0a64a6602fb9626a0237a6d08490c6353505021ad320ad43d26e56f3",
    "0a17e1d0fb326ee5c5100e9c156629d180d1a7f53332a35a6f2da156c993e1df",
    "f236d31787dde8ed7f016e4f044ba2c02659adb1f0902f6c50b3ef6ae9b80584",
    "2028e4dd1544c2d7b183f970b464f86976976623f9fdf4912459c6ce862622fc",
    "b981f4aeeebc8bad33be79330cf1704b24deddd658e3839339236c73d8f120ee",
})
ROWS=[
("family:nan-ar-iran-370","370 g","https://www.nestle.ir/fa/brands/nan-ar","https://www.nestle.ir/sites/g/files/pydnoa236/files/nan-AR.png"),
("base:bebelac-ar","400 g","https://rotbe1.ir/shop/شیر-خشک-ببلاک-ای-آر- -400-گرم/product_10390510",None),
("base:bebelac-lf","400 g","https://payadaroo.com/product/شیر-خشک-ببلاک-ال-اف/","https://payadaroo.com/wp-content/uploads/2021/11/شیر-خشک-ببلاک-ال-اف-Bebelac-LF-Milk-Powder-For-Infants-From-Birth-Onwards-1.jpg"),
("family:aptamil-fms","200 g","https://daroomaroo.com/product/milk-aptamil-fms-200g-powder/","https://daroomaroo.com/wp-content/uploads/2022/01/MILK-APTAMIL-FMS-200G-POWDER.jpg"),
("family:aptamil-ha2-400","400 g","https://payadaroo.com/product/شیر-خشک-آپتامیل-اچ-آ-2/","https://payadaroo.com/wp-content/uploads/2021/11/آپتامیل-اچ-آ-2-Aptamil-HA-2-1.jpg"),
("family:bebjunior-400","400 g","https://payadaroo.com/product/شیر-خشک-ببجونیور/","https://payadaroo.com/wp-content/uploads/2021/11/شیر-خشک-ببجونیور-Bebejunior-Milk-Powder-1.jpg"),
("family:biomil-lf-400","400 g","https://payadaroo.com/product/شیر-خشک-بیومیل-ال-اف/","https://payadaroo.com/wp-content/uploads/2021/11/شیر-خشک-بیومیل-ال-اف-Biomil-LF-Milk-Formula-1.jpg"),
("family:similac-neosure-400","400 g","https://payadaroo.com/product/سیمیلاک-نئوشور/","https://payadaroo.com/wp-content/uploads/2021/11/سیمیلاک-نئوشور-Similac-Neosure-1.jpg"),
("family:similac-total-comfort-1-400","400 g","https://payadaroo.com/product/سیمیلاک-توتال-کامفورت-1/","https://payadaroo.com/wp-content/uploads/2021/11/سیمیلاک-توتال-کامفورت-1-Similac-Total-Comfort-1-1.jpg"),
("family:similac-total-comfort-2-400","400 g","https://payadaroo.com/product/سیمیلاک-توتال-کامفورت-2/","https://payadaroo.com/wp-content/uploads/2021/11/سیمیلاک-توتال-کامفورت-2-Similac-Total-Comfort-2-1.jpg"),
("family:sma-pro-1-400","400 g","https://payadaroo.com/product/شیر-خشک-اس-ام-ای-پرو-1/","https://payadaroo.com/wp-content/uploads/2021/11/شیر-خشک-مخصوص-شیرخواران-از-بدو-تولد-اس-ام-ای-پرو-SMA-Pro-First-Infant-Milk-From-Birth-1.jpg")]
# Independently located product-specific pages; not proof of package weight.
ALTERNATES={
    "base:bebelac-ar": "https://daroomaroo.com/product/شیر-خشک-ببلاک-ا-آر-bebelac-ar-milk-powder/",
    "base:bebelac-lf": "https://daroomaroo.com/product/شیر-خشک-ببلاک-ال-اف-bebelac-lf-milk-powder/",
    "family:bebjunior-400": "https://daroomaroo.com/product/پودر-ببجونیور-400-گ-bebejunior-400-g-powd/",
    "family:aptamil-ha2-400": "https://daroomaroo.com/product/شیر-خشک-آپتامیل-اچ-آ-2-aptamil-ha-2-milk-powder/",
    "family:biomil-lf-400": "https://daroomaroo.com/product/شیر-خشک-بیومیل-ال-اف-biomil-lf-milk-powder/"
}
def run(out):
    assert out!=ROOT and ROOT not in out.parents
    out.mkdir(parents=True,exist_ok=False)
    (out/"originals").mkdir()
    Image.MAX_IMAGE_PIXELS=20_000_000
    catalog={p["key"] for p in json.loads((ROOT/"src/data/clinical-rules/unified-product-review.json").read_text())["items"]}
    targets=set(json.loads((ROOT/"docs/review/catalog-photo-discovery/20261212-active-private-gap-targets.json").read_text())["groupRepresentativeKeys"])
    excluded=set(json.loads((ROOT/"src/data/clinical-rules/owner-catalog-scope-v71.json").read_text())["excludedKeys"])
    assert len(ROWS)==len({r[0] for r in ROWS})==11
    results=[]; seen={}
    for key,weight,page,direct in ROWS:
        assert key in catalog and key in targets and key not in excluded
        if key in ALTERNATES:
            page, direct = ALTERNATES[key], None
        host=urlparse(page).hostname
        r=dict(productKey=key,expectedPackageWeight=weight,sourcePage=page,status="not_acquired",attempts=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False,productionDisplayAllowed=False,reusePermission="not_verified")
        if key.startswith("family:similac-"):r["weightConflictRequiresVisualCheck"]=True
        try:
            urls=[direct] if direct else [c["url"] for c in d.parse(page,d.fetch(page))["candidates"]][:4]
        except (OSError,ValueError,LookupError) as e:
            urls=[];r["attempts"].append(dict(errorType=type(e).__name__,httpStatus=getattr(e,"code",None)))
        for url in urls:
            try:
                raw,fmt,w,h,final=a.acquire(url,host)
                digest=hashlib.sha256(raw).hexdigest()
                if digest in REJECTED:
                    r["attempts"].append(dict(url=url,sha256=digest,reason="historical_quarantine_hash"))
                    continue
                if digest in seen:
                    r["attempts"].append(dict(url=url,sha256=digest,reason="cross_group_duplicate",sameAs=seen[digest]))
                    continue
                if min(w,h)<250:
                    r["attempts"].append(dict(url=url,sha256=digest,reason="low_resolution",width=w,height=h))
                    continue
                file="originals/"+key.replace(":","--")+"."+a.FORMATS[fmt]
                (out/file).write_bytes(raw)
                seen[digest]=key
                r.update(status="candidate_unreviewed",file=file,sha256=digest,width=w,height=h,sourceImageUrl=url,finalUrl=final)
                break
            except (OSError,ValueError,Image.DecompressionBombError) as e:
                r["attempts"].append(dict(url=url,errorType=type(e).__name__,httpStatus=getattr(e,"code",None),reason=str(e)[:160]))
            finally:time.sleep(1)
        results.append(r)
    report=dict(mode="unverified_originals_only",attemptedGroups=len(results),acquired=len(seen),knownQuarantineBlocked=sum(a.get("reason")=="historical_quarantine_hash" for r in results for a in r["attempts"]),photoApprovals=0,rows=results)
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":run(Path(sys.argv[1]).resolve())
