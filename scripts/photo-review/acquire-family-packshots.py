#!/usr/bin/env python3
"""Download exact listed image references into a PRIVATE local folder, never into runtime or Git."""
import hashlib,io,json,sys
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request,urlopen,HTTPRedirectHandler,build_opener
from PIL import Image,ImageOps
ROOT=Path(__file__).resolve().parents[2]
ALLOWED={"api.sabads.com", "bsk.ir", "daroocheh.com", "daroomar.com", "daroomaroo.com", "digionlinepharmacy.com", "dr-shima.com", "firooz.com", "irc.fda.gov.ir", "khayyampharmacy.com", "multikade.ir", "pharmindo.com", "www.davacenter.com", "www.nestle.ir"}
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def acquire(out):
    out=Path(out).expanduser().resolve()
    if out==ROOT or ROOT in out.parents: raise ValueError("private output must be outside repository")
    out.mkdir(mode=0o700,parents=True,exist_ok=False)
    registry=json.loads((ROOT/"src/data/clinical-rules/family-care-intake.json").read_text())
    assert registry["mode"]=="review_only"
    report=[]; seen=set()
    Image.MAX_IMAGE_PIXELS=20_000_000
    for p in registry["products"]:
        x=p["photoReference"]
        if x is None: continue
        row={"id":p["id"],"page":x["page"],"image":x["image"],"status":"not_acquired","clinicalApproval":None,"photoApproval":None}
        try:
            u=urlparse(x["image"])
            if u.scheme!="https" or u.hostname not in ALLOWED or u.username or u.password or u.port not in (None,443): raise ValueError("unapproved source")
            if not p["id"].isascii() or not all(v.isalnum() or v=="-" for v in p["id"]): raise ValueError("invalid id")
            with build_opener(NoRedirect()).open(Request(x["image"],headers={"User-Agent":"MANO product evidence review/1.0"}),timeout=15) as response:
                raw=response.read(8*1024*1024+1)
            if not 32<len(raw)<=8*1024*1024: raise ValueError("image size")
            original=hashlib.sha256(raw).hexdigest()
            with Image.open(io.BytesIO(raw)) as im:
                if im.format not in {"JPEG","PNG","WEBP"} or getattr(im,"n_frames",1)!=1: raise ValueError("unsupported image")
                im=ImageOps.exif_transpose(im).convert("RGBA")
                if min(im.size)<120: raise ValueError("image too small")
                im.thumbnail((1200,1200))
                buf=io.BytesIO();im.save(buf,format="WEBP",quality=88)
            normalized=buf.getvalue(); digest=hashlib.sha256(normalized).hexdigest()
            if digest in seen: raise ValueError("duplicate photo content")
            seen.add(digest);(out/(p["id"]+".webp")).write_bytes(normalized)
            row.update(status="candidate_unreviewed",originalSha256=original,sha256=digest)
        except Exception as e: row["errorType"]=type(e).__name__
        report.append(row)
        print(p["id"],row["status"],row.get("errorType",""))
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print("Acquired",sum(x["status"]=="candidate_unreviewed" for x in report),"of",len(report),"references; all unapproved.")
if __name__=="__main__":
    if len(sys.argv)!=2: raise SystemExit("usage: acquire-family-packshots.py /private/new-folder")
    acquire(sys.argv[1])
