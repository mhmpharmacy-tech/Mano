"""Stage the 97 visually screened and corrected package photos in a disposable review workspace.
All inputs are artifacts of the three fixed download runs, not network URLs.
Never promote candidates to approved photos. No deployment or git push.
"""
import sys,json,hashlib
from pathlib import Path
from io import BytesIO
from PIL import Image,ImageOps
root=Path(__file__).resolve().parents[2]
dest=root/"src/data/catalog-review"
catalog=json.loads((dest/"pediatric-products.json").read_text())
expected={(c["id"],p["id"]) for c in catalog["categories"] for p in c["products"]}
replaced={"biomil-soy","guigoz-1","nan-optipro-1","bebelac-1","bebelac-comfort"}
assert len(expected)==97 and len(sys.argv)==6
assert json.loads((dest/"photo-approvals.json").read_text())["approved"]==[]
assert not (dest/"candidate-photos").exists()
staged=[]; seen=set(); originalkeys=set(); replacementkeys=set(); hashes=set()
Image.MAX_IMAGE_PIXELS=16000000
for idx,path in enumerate(sys.argv[1:]):
    folder=Path(path)
    rows=json.loads((folder/("download-report.json" if idx==0 else "report.json")).read_text())
    for r in rows:
        if r["status"]!="downloaded_candidate": continue
        key=r["category"],r["id"]
        assert key in expected
        if idx<3:
            assert key not in originalkeys
            originalkeys.add(key)
            if key[1] in replaced: continue
        else:
            assert key[1] in replaced and key not in replacementkeys
            replacementkeys.add(key)
        assert key not in seen
        f=folder.joinpath(*key).with_suffix(".jpg") if idx==0 else (folder/"candidates").joinpath(*key).with_suffix(".webp")
        data=f.read_bytes()
        assert hashlib.sha256(data).hexdigest()==r["sha256" if idx==0 else "normalizedSha256"]
        with Image.open(BytesIO(data)) as im:
            assert im.width*im.height<=16000000
            im.load()
            if idx==0:
                pic=ImageOps.exif_transpose(im).convert("RGBA")
                pic.thumbnail((608,608),Image.Resampling.LANCZOS)
                canvas=Image.new("RGB",(640,640),"white")
                canvas.paste(pic,((640-pic.width)//2,(640-pic.height)//2),pic)
                out=BytesIO();canvas.save(out,"WEBP",quality=88,method=6);data=out.getvalue()
            else:
                assert im.format=="WEBP" and im.size==(640,640)
        sha=hashlib.sha256(data).hexdigest()
        assert sha not in hashes and len(data)<=1024*1024
        hashes.add(sha)
        f=(dest/"candidate-photos").joinpath(*key).with_suffix(".webp");f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(data)
        seen.add(key);staged.append(dict(category=key[0],id=key[1],sha256=sha))
assert originalkeys==expected
assert replacementkeys=={k for k in expected if k[1] in replaced}
assert len(staged)==97 and seen==expected
(dest/"photo-candidates.json").write_text(json.dumps(dict(schemaVersion=1,status="visual_review_only",candidates=sorted(staged,key=lambda e:(e["category"],e["id"]))),indent=2)+"\n")
print("Staged exactly 97 visual candidates; all five mismatches replaced; 0 approved.")
