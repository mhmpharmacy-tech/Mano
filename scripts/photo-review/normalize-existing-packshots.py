"""Create review-only standardized packshots; preserve every original and its registry."""
import hashlib, json, math, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageOps, ImageDraw

ROOT=Path(__file__).resolve().parents[2]
SIZE=800
CONTENT=680
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def normalize(src):
    with Image.open(src) as opened:
        if getattr(opened,'n_frames',1)!=1: raise ValueError('animated image')
        if opened.width*opened.height>16000000: raise ValueError('large source')
        rgba=ImageOps.exif_transpose(opened).convert('RGBA')
    rgb=Image.alpha_composite(Image.new('RGBA',rgba.size,'white'),rgba).convert('RGB')
    w,h=rgb.size
    border=[rgb.getpixel((x,y)) for x in range(w) for y in (0,h-1)]+[rgb.getpixel((x,y)) for y in range(h) for x in (0,w-1)]
    white_fraction=sum(min(p)>=245 for p in border)/len(border)
    # Trim only fully white outer padding. Never remove pixels from the package or watermark.
    bbox=ImageChops.difference(rgb,Image.new('RGB',rgb.size,'white')).getbbox()
    if not bbox: raise ValueError('blank source')
    cropped=rgb.crop(bbox)
    scale=min(CONTENT/cropped.width,CONTENT/cropped.height)
    target=tuple(max(1,round(n*scale)) for n in cropped.size)
    fit=cropped.resize(target,Image.Resampling.LANCZOS)
    canvas=Image.new('RGB',(SIZE,SIZE),'white')
    canvas.paste(fit,((SIZE-fit.width)//2,(SIZE-fit.height)//2))
    flags=[]
    if white_fraction<0.98: flags.append('inspect_nonwhite_edge_or_tight_crop')
    if min(cropped.size)<180: flags.append('inspect_low_resolution')
    return canvas,flags,round(white_fraction,4),list(bbox)
def main():
    out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=True)
    data=ROOT/'src/data/catalog-review'
    entries={}
    for name in ('published-product-photos.json','family-representative-visuals.json'):
        for row in json.loads((data/name).read_text())['entries']:
            entries.setdefault(row['path'],[]).append(row)
    for folder in ('related-form-references','recall-identification'):
        for p in (ROOT/'public/assets/images'/folder).glob('*'):
            if p.suffix.lower() in ('.jpg','.jpeg','.png','.webp'):
                entries.setdefault('/'+p.relative_to(ROOT/'public').as_posix(),[])
    rows=[]; thumbs=[]
    for path, refs in sorted(entries.items()):
        src=ROOT/'public'/path.lstrip('/')
        row={'sourcePath':path,'productKeys':[r['productKey'] for r in refs]}
        try:
            actual=digest(src)
            if any(r['sha256']!=actual for r in refs): raise ValueError('original hash mismatch')
            image,flags,white,bbox=normalize(src)
            dst=out/(actual+'.webp')
            image.save(dst,'WEBP',lossless=True,method=4)
            row.update(sourceSha256=actual,preview=dst.name,previewSha256=digest(dst),width=SIZE,height=SIZE,sourceWhiteEdgeFraction=white,crop=bbox,reviewFlags=flags,status='visual_review_required' if flags else 'geometry_normalized')
            thumb=image.copy();thumb.thumbnail((140,140));thumbs.append((thumb,len(rows)+1))
        except Exception as exc: row.update(status='error',error=str(exc))
        rows.append(row)
    for page in range(0,len(thumbs),80):
        part=thumbs[page:page+80];sheet=Image.new('RGB',(8*160,math.ceil(len(part)/8)*165),'white');draw=ImageDraw.Draw(sheet)
        for k,(img,num) in enumerate(part):
            x=(k%8)*160;y=(k//8)*165;sheet.paste(img,(x+10,y));draw.text((x+10,y+142),str(num),fill='black')
        sheet.save(out/f'contact-{page//80+1:02d}.jpg',quality=90)
    report={'sourceCount':len(rows),'normalizedCount':sum('preview' in r for r in rows),'manualReviewCount':sum(r['status']=='visual_review_required' for r in rows),'errors':sum(r['status']=='error' for r in rows),'publicationAuthorized':False,'clinicalApprovalGranted':False,'entries':rows}
    (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({k:v for k,v in report.items() if k!='entries'}))
    if report['errors']: raise SystemExit(1)
if __name__=='__main__': main()
