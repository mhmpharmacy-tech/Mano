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

# Individually reviewed preview-space boundaries for the remaining flagged sources.
# The full package remains in the original; only the presentation derivative is masked.
REVIEW_RECTS = {
  "056de1536c659270e7d69962a204d8aadec4d2a73915f21d04e49f6c26f1e3a8": [
    100,
    68,
    145,
    171
  ],
  "0c769e0744ee62fee1ddaa9c34701fef17591220a1c186218406c3bc7a31a8c3": [
    49,
    20,
    181,
    220
  ],
  "0e1adb64fa1bba858b46ef3ef6922921d709233ecf5e24551ad03cbb981ca988": [
    83,
    17,
    169,
    202
  ],
  "72eed0dcf9a21680936df472c021b27b786548fa65b8fe4e6c5feed70da15e1b": [
    41,
    18,
    182,
    223
  ],
  "b69e44266227da0dbc6971494ae8b74b8f867c094c458375ee91d5bf99453d6d": [
    21,
    17,
    223,
    223
  ],
  "c3a888f48865ee03fb985bba245d991265d8cbe7bf2286327fd18ebc9cb8b0c5": [
    44,
    70,
    170,
    183
  ],
  "c40370bf7c5f736cb5d5773e96f0111b94ed054ebd9339cf9fd8e4b2b4a76b2f": [
    80,
    62,
    163,
    197
  ],
  "c65950b7b5ce4ca3ba1e71255f51deef1477e5905d801170c5495c4b25ba728b": [
    50,
    25,
    194,
    220
  ],
  "a6b41bdb9f5e2c53913c4c670573616ab617e114ddc30bb929f738c016f8218c": [
    41,
    17,
    199,
    222
  ],
  "0881c4515bf2ccef2aa10f6a5dc55aa917b713f9c1772b69343f514d55d5b743": [
    47,
    21,
    193,
    221
  ],
  "088da745a68ab498d4a6a09313915ac3724afe002a24344e6158ed7917b75654": [
    40,
    18,
    201,
    221
  ],
  "0b19d5acb40b8f818e29e9816866b90a947a806bdf3a712bcb03403edb83dd0a": [
    19,
    17,
    224,
    222
  ],
  "0be10882de4de832c24bd3280914cc804c9b9052cd853a4a8359d6a03522dd0f": [
    18,
    18,
    222,
    229
  ],
  "16920e9422946235c222ae66434a9d35fcde1762f295b5897bc2c9bd9ffc5ead": [
    18,
    21,
    221,
    227
  ],
  "1c9d39bc8499b7a4a718e9723e15f8cc7dcdeec7ba91935e8d8f58f1d9ee5732": [
    62,
    17,
    160,
    185
  ],
  "246f78af592ec7bfcb4374082108da6016eecbb8d4919c8fa90495adbef7e4ec": [
    34,
    20,
    200,
    225
  ],
  "256d3f0e354330287ec61ddd0a15727391e7760d2389500eb3ee87e6db64f495": [
    21,
    17,
    223,
    222
  ],
  "28fa47a96778ca39adb5d2a6d11c87d26cf6fe0dd26096d6d1bcba235d811114": [
    72,
    18,
    168,
    181
  ],
  "393dec694b541e7595bc7c242affc719915356e4373368302721e2a33f0740a7": [
    56,
    15,
    168,
    221
  ],
  "40cb40e87270f5407d8821b45f883360edd439a1b525b7040d7a3732a9c458d0": [
    28,
    16,
    214,
    224
  ],
  "4a4f846df647da9c603eae6235544396a50c2f1ea587ec7c42b7d75d20a0519f": [
    79,
    18,
    161,
    222
  ],
  "56561cf33e7041b93f7d28b5cbcd2cc31da0119af97d3779eb4dd2db76dac39e": [
    50,
    17,
    197,
    214
  ],
  "61f8546611f59a34e324ed56e3fa729df00eb2ac7c1aeb99d88a4f8f8e61aeb6": [
    30,
    19,
    204,
    221
  ],
  "61fe7abdc837e36eecd90d12c50bf097a5687eb33255266b54fac87067a0dca5": [
    72,
    16,
    161,
    194
  ],
  "72231eed3abe12068ad76330315ea5ee0f4dcbf37df7be3188a665a0e3e4a1f4": [
    61,
    18,
    168,
    221
  ],
  "986a46de242ef3db0ddc5fd35c3767da8db0c5a289ca50d7b2cbd941c9f33fbc": [
    21,
    17,
    222,
    222
  ],
  "a4d726da2492e8a0d63b055b9b0ed7a548c54157dfb533075399b0af22345efa": [
    32,
    26,
    210,
    217
  ],
  "b3d53b22cd3bc854aaa527f6e0486fcff4deefe6e392ae25de7f901f49196d16": [
    89,
    20,
    161,
    223
  ],
  "b787c3b1a3cb8165ce24f6c9b53c8afc562b27d43f6bee7b260c242490fc0cd0": [
    36,
    17,
    192,
    222
  ],
  "c726f3991c17145f76f98b5d6bfcb80b9ea9d57f235215c7606a4d65f0dedd5e": [
    67,
    17,
    171,
    222
  ],
  "d2c72c67d831c1be2760324764815099199c186c147dbba7048c92c5f659a0b7": [
    80,
    30,
    160,
    223
  ],
  "f8fc45930b8076bd4dca12d4ebd56b8ae3d1910cdd0184e8e3f8db5a3029e610": [
    76,
    57,
    172,
    172
  ]
}
REVIEW_POLYS = {
  "7ffdf88ff1542c0abfda60f493449a3a40b24edb964bcb5e65163a910b2bc1ac": [
    [
      [
        358,
        257
      ],
      [
        460,
        254
      ],
      [
        490,
        259
      ],
      [
        490,
        533
      ],
      [
        458,
        550
      ],
      [
        358,
        546
      ]
    ],
    [
      [
        291,
        294
      ],
      [
        322,
        292
      ],
      [
        328,
        300
      ],
      [
        333,
        360
      ],
      [
        346,
        366
      ],
      [
        350,
        393
      ],
      [
        350,
        534
      ],
      [
        345,
        543
      ],
      [
        332,
        548
      ],
      [
        287,
        549
      ],
      [
        273,
        542
      ],
      [
        271,
        534
      ],
      [
        271,
        393
      ],
      [
        275,
        368
      ],
      [
        287,
        360
      ]
    ]
  ],
  "95d46fc004f948c75e0fb0aec7258dcd567c56d35174322dc9c2ed40c29c0660": [
    [
      [
        374,
        90
      ],
      [
        592,
        75
      ],
      [
        623,
        81
      ],
      [
        656,
        94
      ],
      [
        652,
        680
      ],
      [
        586,
        704
      ],
      [
        374,
        679
      ]
    ],
    [
      [
        220,
        100
      ],
      [
        242,
        96
      ],
      [
        287,
        97
      ],
      [
        306,
        105
      ],
      [
        313,
        118
      ],
      [
        313,
        165
      ],
      [
        319,
        173
      ],
      [
        309,
        180
      ],
      [
        310,
        195
      ],
      [
        332,
        224
      ],
      [
        356,
        251
      ],
      [
        374,
        289
      ],
      [
        381,
        322
      ],
      [
        377,
        678
      ],
      [
        371,
        693
      ],
      [
        351,
        707
      ],
      [
        174,
        709
      ],
      [
        155,
        701
      ],
      [
        144,
        685
      ],
      [
        143,
        322
      ],
      [
        150,
        287
      ],
      [
        170,
        253
      ],
      [
        197,
        223
      ],
      [
        216,
        196
      ],
      [
        218,
        180
      ],
      [
        208,
        173
      ],
      [
        216,
        165
      ],
      [
        215,
        118
      ]
    ]
  ],
  "e57f617015f81733049dd6ae01b4d00633114bd26685f33a642b108fda70cd73": [
    [
      [
        215,
        191
      ],
      [
        350,
        182
      ],
      [
        376,
        194
      ],
      [
        397,
        215
      ],
      [
        395,
        630
      ],
      [
        254,
        652
      ],
      [
        226,
        625
      ],
      [
        214,
        263
      ]
    ],
    [
      [
        458,
        222
      ],
      [
        466,
        207
      ],
      [
        480,
        201
      ],
      [
        492,
        204
      ],
      [
        505,
        216
      ],
      [
        510,
        235
      ],
      [
        510,
        293
      ],
      [
        520,
        301
      ],
      [
        525,
        322
      ],
      [
        526,
        375
      ],
      [
        539,
        394
      ],
      [
        546,
        412
      ],
      [
        546,
        628
      ],
      [
        539,
        638
      ],
      [
        522,
        646
      ],
      [
        448,
        647
      ],
      [
        425,
        639
      ],
      [
        418,
        629
      ],
      [
        417,
        413
      ],
      [
        424,
        397
      ],
      [
        438,
        379
      ],
      [
        438,
        323
      ],
      [
        442,
        302
      ],
      [
        453,
        294
      ],
      [
        455,
        235
      ]
    ]
  ]
}

def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def silhouette(preview,sha):
    a=np.array(preview.convert('RGB'))
    if sha in REVIEW_POLYS:
        m=np.zeros((800,800),np.uint8)
        for p in REVIEW_POLYS[sha]:cv2.fillPoly(m,[np.array(p,np.int32)],255)
        return Image.fromarray(m)
    if sha in REVIEW_RECTS:
        small=cv2.resize(a,(400,400),interpolation=cv2.INTER_AREA)
        x0,y0,x1,y1=[round(v*400/240) for v in REVIEW_RECTS[sha]]
        mask=np.zeros((400,400),np.uint8)
        b=np.zeros((1,65),np.float64);f=b.copy()
        cv2.grabCut(small,mask,(x0,y0,x1-x0,y1-y0),b,f,3,cv2.GC_INIT_WITH_RECT)
        m=np.where((mask==1)|(mask==3),255,0).astype(np.uint8)
        cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);m[:]=0
        for contour in cs:
            if cv2.contourArea(contour)>60:cv2.drawContours(m,[contour],-1,255,-1)
        if np.count_nonzero(m)<500:raise ValueError('empty reviewed silhouette')
        return Image.fromarray(m).resize((800,800),Image.Resampling.NEAREST)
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
    manual=sha in RECTS or sha in POLYS or sha in REVIEW_RECTS or sha in REVIEW_POLYS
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
