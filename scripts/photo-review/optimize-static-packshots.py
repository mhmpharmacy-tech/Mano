"""Loss-limited optimization of static review photos; no content or identity alteration."""
import argparse, hashlib, io, json, math, statistics
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED
import numpy as np
from PIL import Image

FLAGS=('photoApproved','labelVerified','clinicalApproved','runtimeImported')
def sha(b):return hashlib.sha256(b).hexdigest()
def need(ok,msg):
    if not ok: raise ValueError(msg)
def optimize(r,raw):
    need(sha(raw)==r['displaySha256'],'source derivative hash mismatch')
    with Image.open(io.BytesIO(raw)) as im:
        need(im.format=='WEBP' and im.n_frames==1 and im.size==(r['displayWidth'],r['displayHeight']),'invalid static derivative')
        src=im.convert('RGBA' if 'A' in im.getbands() else 'RGB')
    reference=np.asarray(src,dtype=np.int16)
    best=raw; chosen='existing'; psnr=None; mean_error=0.0
    for quality in (76,84):
        out=io.BytesIO();src.save(out,format='WEBP',quality=quality,method=4,alpha_quality=100,exact=True)
        cand=out.getvalue()
        if len(cand)>=len(best):continue
        with Image.open(io.BytesIO(cand)) as im:
            need(im.n_frames==1 and im.size==src.size,'optimizer changed geometry')
            target=np.asarray(im.convert(src.mode),dtype=np.int16)
        if src.mode=='RGBA' and not np.array_equal(reference[:,:,3],target[:,:,3]):continue
        delta=(reference[:,:,:3]-target[:,:,:3]).astype(np.float32)
        if src.mode=='RGBA': delta=delta*(reference[:,:,3:4]/255.0)
        mse=float(np.mean(delta**2)); score=10*math.log10(255**2/max(mse,1e-12))
        lum=reference[:,:,:3].mean(axis=2); edges=np.zeros(lum.shape,dtype=bool)
        edges[:,1:] |= np.abs(np.diff(lum,axis=1))>=24
        edges[1:,:] |= np.abs(np.diff(lum,axis=0))>=24
        edge_mae=float(np.abs(delta[edges]).mean()) if edges.any() else 0.0
        if score>=36 and edge_mae<=5.0:
            best=cand;chosen=quality;psnr=round(score,2);mean_error=round(edge_mae,2);break
    entry={k:r[k] for k in ('productKey','sourceImageUrl','sourcePage','originalSha256','archiveId','archiveSha256','reusePermission',*FLAGS)}
    entry.update(file=r['productKey'].replace(':','--')+'.webp',sha256=sha(best),width=src.width,height=src.height,format='WEBP',frames=1,bytes=len(best),previousBytes=len(raw),previousDisplaySha256=sha(raw),encodingQuality=chosen,psnrDb=psnr,edgeMeanAbsoluteError=mean_error,visualDisposition='packshot_candidate')
    return entry,best

def run(package,out):
    with ZipFile(package) as z:
        m=json.loads(z.read('manifest.json'));need(m['mode']=='review_only_unapproved','wrong mode')
        rows=[r for r in m['entries'] if r['visualDisposition']=='packshot_candidate'];need(all(all(r.get(f) is False for f in FLAGS) and r.get('reusePermission')=='not_verified' for r in rows),'approval boundary')
        import re
        need(all(re.fullmatch(r'(?:base|family):[a-z0-9][a-z0-9_-]*',r['productKey']) for r in rows),'unsafe key')
        jobs=[(r,z.read(r['displayFile'])) for r in rows]
    with ThreadPoolExecutor(max_workers=4) as pool:
        results=list(pool.map(lambda x:optimize(*x),jobs))
    entries=[r for r,b in results];need(len({r['productKey'] for r in entries})==len({r['sha256'] for r in entries})==len(entries),'duplicate key or image')
    before=sum(r['previousBytes'] for r in entries);after=sum(r['bytes'] for r in entries)
    summary=dict(count=len(entries),beforeBytes=before,afterBytes=after,savedPercent=round(100*(1-after/before),2),reencoded=sum(r['encodingQuality']!='existing' for r in entries),retained=sum(r['encodingQuality']=='existing' for r in entries),minPSNR=min((r['psnrDb'] for r in entries if r['psnrDb'] is not None),default=None),medianBytes=int(statistics.median(r['bytes'] for r in entries)),maxBytes=max(r['bytes'] for r in entries),gifFiles=0,animatedFiles=0,duplicateDigests=0)
    manifest=dict(schemaVersion=1,mode='private_bulk_packshot_review_only',sourcePackageSha256=sha(package.read_bytes()),optimizationPolicy='Static WebP; preserve dimensions, alpha, all package content and colors; no fabricated text; PSNR >=36 dB and strong-edge mean absolute error <=5 for re-encoding; retain existing if threshold fails. Neutral theme applied by viewer, not image manipulation.',summary=summary,entries=entries)
    with ZipFile(out,'w',compression=ZIP_STORED) as z:
        for r,b in results:z.writestr('docs/review/packshots/20261206-bulkprivate/'+r['file'],b)
        z.writestr('docs/review/packshots/20261206-bulkprivate/manifest.json',json.dumps(manifest,ensure_ascii=False,indent=2))
    with ZipFile(out) as z:need(z.testzip() is None,'invalid output zip')
    print(json.dumps(summary,indent=2));print('ZIP',out.stat().st_size,sha(out.read_bytes()))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('package',type=Path);p.add_argument('output',type=Path);a=p.parse_args();need(not a.output.exists(),'refusing overwrite');run(a.package,a.output)
