"""Extract private packshot candidates from the official Behestan catalogue.
Never associate 360g images with 400g records. No runtime or clinical approval.
"""
import hashlib, json, sys, io
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
import fitz
from PIL import Image
URL="https://behestan-chc.com/wp-content/uploads/2024/11/Behestan_Behdasht-Product-List_v2.pdf"
ROOT=Path(__file__).resolve().parents[2]
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
def png_from_pixmap(pm):
    if pm.colorspace is None:raise ValueError("image mask without colorspace")
    if pm.colorspace.n!=3:pm=fitz.Pixmap(fitz.csRGB,pm)
    return pm,pm.tobytes("png")
def self_test():
    for cs in (fitz.csCMYK,fitz.csRGB,fitz.csGRAY):
        pm=fitz.Pixmap(cs,fitz.IRect(0,0,4,4),False)
        pm.clear_with(128)
        converted,raw=png_from_pixmap(pm)
        assert converted.colorspace.n==3
        Image.open(io.BytesIO(raw)).verify()
def run(out):
    self_test()
    if ROOT==out or ROOT in out.parents:raise ValueError("external output required")
    (out/"originals").mkdir(parents=True,exist_ok=False)
    report=dict(mode="private_pdf_embedded_image_candidates",source=URL,rows=[],approvedPhotos=0,clinicalApproved=False,runtimeImported=False)
    try:
        with build_opener(NoRedirect()).open(Request(URL,headers={"User-Agent":"MANO source audit/1.0"}),timeout=30) as r:
            raw=r.read(25*1024*1024+1)
        if not raw.startswith(b"%PDF") or len(raw)>25*1024*1024:raise ValueError("invalid PDF or size")
        report["pdfSha256"]=hashlib.sha256(raw).hexdigest()
        with fitz.open(stream=raw,filetype="pdf") as pdf:
            if len(pdf)!=20:raise ValueError("page count changed; re-review")
            for page_no,key in [(2,"unmapped-similac-total-comfort-1-360g"),(3,"unmapped-similac-total-comfort-2-360g"),(13,"family:behestan-prospan-cherry-100")]:
                p=pdf[page_no]; row=dict(page=page_no+1,productKey=key,status="needs_visual_review",images=[],errors=[],photoApproved=False,labelVerified=False,clinicalApproved=False,runtimeImported=False)
                for j,info in enumerate(p.get_image_info(xrefs=True)):
                    xref=info.get("xref",0)
                    b=fitz.Rect(info["bbox"]);r=p.rect
                    if not xref or b.x0/r.width<0.22 or b.x1/r.width>0.80 or b.y0/r.height<0.04 or b.y1/r.height>0.41 or b.width/r.width<0.12 or b.height/r.height<0.12:continue
                    try:
                        pm=fitz.Pixmap(pdf,xref)
                        if pm.width*pm.height>20_000_000 or min(pm.width,pm.height)<200:continue
                        pm,rawimage=png_from_pixmap(pm)
                        Image.open(io.BytesIO(rawimage)).verify()
                        name=f"originals/page-{page_no+1}-{j}.png"
                        (out/name).write_bytes(rawimage)
                        row["images"].append(dict(file=name,sha256=hashlib.sha256(rawimage).hexdigest(),width=pm.width,height=pm.height,bbox=list(b),sourceXref=xref))
                    except (OSError,ValueError,RuntimeError) as e:
                        row["errors"].append(dict(sourceXref=xref,error=str(e)[:200]))
                report["rows"].append(row)
    except (OSError,ValueError,RuntimeError) as e:report["error"]=str(e)[:300]
    report["candidateImageObjects"]=sum(len(r["images"]) for r in report["rows"])
    (out/"acquisition-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
if __name__=="__main__":
    if sys.argv[1]=="--self-test":self_test()
    else:run(Path(sys.argv[1]).resolve())
