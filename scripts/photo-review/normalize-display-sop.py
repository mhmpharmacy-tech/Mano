"""MANO 1600px display derivatives, with source hashes and explicit masks.
Original publication and clinical registries remain immutable."""
import hashlib, importlib.util, json, math, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageOps, ImageDraw
import cv2
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
SIZE=1600
CONTENT=1312
spec=importlib.util.spec_from_file_location('geometry',Path(__file__).with_name('normalize-existing-packshots.py'))
geometry=importlib.util.module_from_spec(spec);spec.loader.exec_module(geometry)
# Masks are pinned to the source hashes reviewed on 2026-12-16; coordinates in the
# existing 800px preview space. No generative fill, invented lettering or recoloring.
RECTS={
 'c40370bf7c5f736cb5d5773e96f0111b94ed054ebd9339cf9fd8e4b2b4a76b2f':(270,206,265,460),
 '1c9d39bc8499b7a4a718e9723e15f8cc7dcdeec7ba91935e8d8f58f1d9ee5732':(205,48,310,575),
 '61fe7abdc837e36eecd90d12c50bf097a5687eb33255266b54fac87067a0dca5':(235,50,320,585),
 '7ffdf88ff1542c0abfda60f493449a3a40b24edb964bcb5e65163a910b2bc1ac':(275,233,220,320),
}
POLYS={
 '056de1536c659270e7d69962a204d8aadec4d2a73915f21d04e49f6c26f1e3a8':[[(363,232),(458,232),(461,248),(458,277),(450,291),(461,307),(473,335),(477,364),(476,522),(471,548),(456,560),(432,565),(385,563),(357,556),(345,543),(341,525),(341,367),(344,344),(351,323),(369,292),(364,278)]],
 '77814c3e976ae8a8b5c754f8b660fde6c4a9ece65bd2775ce1d5690da75518af':[[(116,274),(155,266),(350,270),(385,280),(385,646),(155,687),(116,637)],[(576,235),(677,256),(661,332),(670,344),(596,635),(527,666),(478,680),(439,670),(400,638),(400,576),(467,549),(533,302),(558,297)]],
 '28fa47a96778ca39adb5d2a6d11c87d26cf6fe0dd26096d6d1bcba235d811114':[[(246,67),(264,62),(414,63),(435,69),(440,78),(440,258),(456,253),(467,151),(478,146),(510,148),(516,153),(524,248),(540,261),(546,273),(546,328),(547,351),(544,373),(552,389),(553,569),(547,583),(530,592),(506,596),(458,596),(432,592),(416,581),(411,568),(280,571),(244,537)]],
 'c70dec01c33a10089f9a20be12029a299cb3d36385ac77c3ac230481405a89f4':[[(204,290),(602,262),(586,421),(255,533),(228,508)]],
 '98949203c53868c78513516335ceaef4c15f526a511d40ba7fd845f1d0cd92ae':[[(302,277),(310,266),(338,260),(375,257),(448,257),(493,260),(517,266),(529,279),(526,295),(520,543),(508,555),(484,565),(439,571),(387,570),(344,565),(317,555),(307,542)]],
}
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def silhouette(preview,sha):
    a=np.array(preview.convert('RGB'))
    bg=np.zeros((1,65),np.float64);fg=bg.copy()
    if sha in RECTS:
        mask=np.zeros((800,800),np.uint8)
        cv2.grabCut(a,mask,RECTS[sha],bg,fg,5,cv2.GC_INIT_WITH_RECT)
    else:
        m=np.zeros((800,800),np.uint8)
        for p in POLYS[sha]:cv2.fillPoly(m,[np.array(p,np.int32)],255)
        if sha.startswith(('056de153','28fa47a9')):
            return Image.fromarray(m)
        k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15))
        outer=cv2.dilate(m,k);inner=cv2.erode(m,k)
        mask=np.full((800,800),cv2.GC_BGD,np.uint8)
        mask[outer>0]=cv2.GC_PR_BGD;mask[m>0]=cv2.GC_PR_FGD;mask[inner>0]=cv2.GC_FGD
        cv2.grabCut(a,mask,None,bg,fg,3,cv2.GC_INIT_WITH_MASK)
    m=np.where((mask==1)|(mask==3),255,0).astype(np.uint8)
    contours,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);m[:]=0
    for c in contours:
        if cv2.contourArea(c)>200:cv2.drawContours(m,[c],-1,255,-1)
    if np.count_nonzero(m)<2000:raise ValueError('empty silhouette')
    return Image.fromarray(m)
def render(src,sha):
    preview,flags,edge,bbox=geometry.normalize(src)
    with Image.open(src) as im: rgba=ImageOps.exif_transpose(im).convert('RGBA')
    rgb=Image.alpha_composite(Image.new('RGBA',rgba.size,'white'),rgba).convert('RGB')
    cropped=rgb.crop(tuple(bbox))
    manual=sha in RECTS or sha in POLYS
    if manual:
        s=min(680/cropped.width,680/cropped.height)
        w,h=[max(1,round(n*s)) for n in cropped.size]
        x,y=(800-w)//2,(800-h)//2
        m=silhouette(preview,sha).crop((x,y,x+w,y+h)).resize(cropped.size,Image.Resampling.NEAREST)
        cropped=Image.composite(cropped,Image.new('RGB',cropped.size,'white'),m)
    # Preserve opaque near-white package pixels, including the white label and carton.
    # Trim only exact white, never apply a global whitening filter.
    bb=ImageChops.difference(cropped,Image.new('RGB',cropped.size,'white')).getbbox()
    if not bb:raise ValueError('empty product')
    cropped=cropped.crop(bb)
    scale=CONTENT/max(cropped.size)
    w,h=[max(1,round(n*scale)) for n in cropped.size]
    fit=cropped.resize((w,h),Image.Resampling.LANCZOS)
    canvas=Image.new('RGB',(SIZE,SIZE),'white')
    canvas.paste(fit,((SIZE-w)//2,(SIZE-h)//2))
    return canvas,flags,manual,(w,h)
def main():
    cv2.setNumThreads(1);cv2.setRNGSeed(20261216)
    data=ROOT/'src/data/catalog-review';out=ROOT/'public/assets/images/normalized-display'
    out.mkdir(parents=True,exist_ok=True)
    entries={}
    for name in ('published-product-photos.json','family-representative-visuals.json'):
        for row in json.loads((data/name).read_text())['entries']:
            entries.setdefault(row['path'],[]).append(row)
    for folder in ('related-form-references','recall-identification'):
        for p in (ROOT/'public/assets/images'/folder).glob('*'):
            if p.suffix.lower() in ('.jpg','.jpeg','.png','.webp'):
                entries.setdefault('/'+p.relative_to(ROOT/'public').as_posix(),[])
    rows=[];thumbs=[]
    for path,refs in sorted(entries.items()):
        src=ROOT/'public'/path.lstrip('/');sha=digest(src)
        if any(r['sha256']!=sha for r in refs):raise ValueError('source hash mismatch: '+path)
        image,flags,manual,(w,h)=render(src,sha)
        dst=out/(sha+'.webp');image.save(dst,'WEBP',lossless=True,method=3)
        with Image.open(dst) as check:
            assert check.format=='WEBP' and check.size==(1600,1600) and check.n_frames==1
            assert all(check.getpixel(p)==(255,255,255) for p in [(0,0),(1599,0),(0,1599),(1599,1599)])
        assert digest(src)==sha and max(w,h)==CONTENT
        # Non-white edge flags on other sources remain visible in the review report;
        # low resolution is a source limitation and is never claimed to be recovered.
        unresolved='inspect_nonwhite_edge_or_tight_crop' in flags and not manual
        rows.append({'sourcePath':path,'sourceSha256':sha,'displayPath':'/assets/images/normalized-display/'+dst.name,'displaySha256':digest(dst),'productKeys':[r['productKey'] for r in refs],'width':SIZE,'height':SIZE,'longSide':CONTENT,'sourceFlags':flags,'backgroundMethod':'source_pinned_mask' if manual else 'white_canvas_only','displayAllowed':not unresolved,'clinicalApprovalGranted':False})
        if flags:
            thumb=image.copy();thumb.thumbnail((180,180));thumbs.append((thumb,len(rows)))
    manifest={'schemaVersion':1,'purpose':'display_derivative_only','clinicalApprovalGranted':False,'entries':rows}
    (data/'normalized-display-photos.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    report=Path(sys.argv[1]);report.mkdir(parents=True,exist_ok=True)
    (report/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    for start in range(0,len(thumbs),64):
        part=thumbs[start:start+64];sheet=Image.new('RGB',(8*200,math.ceil(len(part)/8)*208),'white');draw=ImageDraw.Draw(sheet)
        for i,(im,n) in enumerate(part):
            x=i%8*200;y=i//8*208;sheet.paste(im,(x+10,y));draw.text((x+10,y+184),str(n),fill='black')
        sheet.save(report/f'flagged-{start//64+1}.jpg',quality=92)
    print(json.dumps({'sources':len(rows),'derivatives':len({r['displayPath'] for r in rows}),'masked':sum(r['backgroundMethod']=='source_pinned_mask' for r in rows),'displayAllowed':sum(r['displayAllowed'] for r in rows),'edgeReviewRemaining':sum(not r['displayAllowed'] for r in rows),'lowResolution':sum('inspect_low_resolution' in r['sourceFlags'] for r in rows)}))
if __name__=='__main__':main()
